import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DeepPartial, EntityManager } from 'typeorm';

import {
  CreateContactAddressDto,
  DeleteManyContactAddressesDto,
  FindContactAddressDto,
  ResumeAddressFieldsDto,
  UpdateContactAddressDto,
  UpsertManyContactAddressesDto,
} from '@/auth/contact-addresses/dto';
import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import {
  ContactAddressFindOne,
  ContactAddressImport,
} from '@/auth/contact-addresses/types';
import { ContactsService } from '@/auth/contacts/service';
import { ImportSkippedRow, ImportWriteResult } from '@/shared/types';
import { createLocation } from '@/shared/utils';

// A value that is set and not empty.
function isFilled(value: string | null | undefined): value is string {
  return value != null && value !== '';
}

@Injectable()
export class ContactAddressesService {
  constructor(
    private readonly contactAddressRepository: ContactAddressRepository,
    private readonly contactsService: ContactsService,
  ) {}

  /**
   * Best-effort enrichment of a Contact's address from resume-parsed
   * free-text fields (see ResumeService.syncContact) — never fatal, never
   * fabricated. Only ever UPDATES an address that already exists: creating
   * one from scratch would require country_code/state_code/label/location
   * (see BaseAddressWithoutLabelEntity), none of which Affinda's free-text
   * output can reliably supply, and this codebase never fabricates a value
   * for a required column (see ResumeService.syncEmploymentHistories for
   * the same principle applied elsewhere). A Contact with no address yet
   * simply isn't enriched — its resume-parsed candidate fields are still
   * saved everywhere else the parse succeeded.
   */
  async syncResumeAddress(
    contactId: string,
    fields: ResumeAddressFieldsDto,
  ): Promise<void> {
    if (
      !isFilled(fields.city) &&
      !isFilled(fields.state) &&
      !isFilled(fields.country) &&
      !isFilled(fields.postalCode)
    ) {
      return;
    }

    const address =
      await this.contactAddressRepository.findOneForContact(contactId);
    if (address == null) {
      return;
    }

    if (isFilled(fields.city)) {
      address.city = fields.city;
    }
    if (isFilled(fields.state)) {
      address.state = fields.state;
    }
    if (isFilled(fields.country)) {
      address.country = fields.country;
    }
    if (isFilled(fields.postalCode)) {
      address.zipCode = fields.postalCode;
    }

    await this.contactAddressRepository.save(address);
  }

  async findAll(dto: FindContactAddressDto) {
    const [addresses, total] = await this.contactAddressRepository.findAll(dto);

    return { data: addresses, total };
  }

  async findById(contactAddressId: string) {
    const address =
      await this.contactAddressRepository.findById(contactAddressId);

    if (address == null) {
      throw new NotFoundException('Contact address not found');
    }

    return address;
  }

  async create(dto: CreateContactAddressDto) {
    const { latitude, longitude, ...addressDto } = dto;

    await this.contactsService.findOneById(dto.contactId);

    // The label is checked under the contact's lock, so of two requests
    // adding the same label the second sees the first's row and gets a 409.
    return this.contactAddressRepository.withLockedContact(
      dto.contactId,
      async (manager) => {
        await this.checkExistingAddress(
          { contactId: dto.contactId, label: dto.label },
          undefined,
          manager,
        );

        return this.contactAddressRepository.create(
          { ...addressDto, location: createLocation(latitude, longitude) },
          manager,
        );
      },
    );
  }

  // The location only changes when both coordinates are sent, so omitting
  // them keeps the current one.
  async update(contactAddressId: string, dto: UpdateContactAddressDto) {
    const { latitude, longitude, ...addressDto } = dto;

    const address = await this.findById(contactAddressId);

    if (isFilled(dto.label) && dto.label !== address.label) {
      await this.checkExistingAddress(
        { contactId: address.contactId, label: dto.label },
        contactAddressId,
      );
    }

    const location = createLocation(latitude, longitude);

    return this.contactAddressRepository.update(address, {
      ...addressDto,
      ...(location !== null && { location }),
    });
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list. A new address whose
  // label belongs to a soft-deleted row restores that row instead, since the
  // (contact_id, label) unique index still counts deleted rows.
  async upsertMany({ contactId, addresses }: UpsertManyContactAddressesDto) {
    await this.contactsService.findOneById(contactId);

    const addressIds: string[] = [];
    const labels: string[] = [];

    for (const address of addresses) {
      if (isFilled(address.contactAddressId)) {
        addressIds.push(address.contactAddressId);
      }
      labels.push(address.label);
    }

    this.checkDuplicateLabels(labels);

    // Every read the writes depend on runs after the contact lock, in the
    // same transaction (see withLockedContact).
    await this.contactAddressRepository.withLockedContact(
      contactId,
      (manager) =>
        this.writeAddresses(contactId, addresses, addressIds, labels, manager),
    );

    return this.contactAddressRepository.findAllForContact(contactId);
  }

  private async writeAddresses(
    contactId: string,
    addresses: UpsertManyContactAddressesDto['addresses'],
    addressIds: string[],
    labels: string[],
    manager: EntityManager,
  ) {
    const existingAddresses = await this.findAddressesForContact(
      contactId,
      addressIds,
      manager,
    );
    const existingAddressesById = new Map(
      existingAddresses.map((address) => [address.contactAddressId, address]),
    );

    const labelHolders =
      await this.contactAddressRepository.findByLabelsForContact(
        contactId,
        labels,
        manager,
      );
    const labelHoldersByLabel = new Map(
      labelHolders.map((address) => [address.label, address]),
    );

    const restoreIds: string[] = [];

    const entities = addresses.map(
      ({ contactAddressId, latitude, longitude, ...address }) => {
        const location = createLocation(latitude, longitude);
        const labelHolder = labelHoldersByLabel.get(address.label);
        const isLabelTakenByOtherRow =
          labelHolder !== undefined &&
          labelHolder.contactAddressId !== contactAddressId;

        if (isFilled(contactAddressId)) {
          if (isLabelTakenByOtherRow) {
            throw new ConflictException(
              `Address label "${address.label}" is already used by another address of this contact`,
            );
          }

          return this.contactAddressRepository.assign(
            existingAddressesById.get(contactAddressId) as ContactAddressEntity,
            { ...address, ...(location !== null && { location }) },
          );
        }

        if (labelHolder === undefined) {
          return this.contactAddressRepository.build({
            ...address,
            contactId,
            location,
          });
        }

        if (labelHolder.deletedAt === null) {
          throw new ConflictException(
            `Address label "${address.label}" is already used by another address of this contact`,
          );
        }

        restoreIds.push(labelHolder.contactAddressId);
        labelHolder.deletedAt = null;

        return this.contactAddressRepository.assign(labelHolder, {
          ...address,
          ...(location !== null && { location }),
        });
      },
    );

    await this.contactAddressRepository.saveMany(entities, restoreIds, manager);
  }

  async deleteManyForContact({
    contactId,
    contactAddressIds,
  }: DeleteManyContactAddressesDto) {
    await this.findAddressesForContact(contactId, contactAddressIds);

    return this.contactAddressRepository.deleteMany(contactAddressIds);
  }

  async delete(contactAddressId: string) {
    await this.findById(contactAddressId);

    return this.contactAddressRepository.delete(contactAddressId);
  }

  // Bulk contact import (see ContactsImporter). Labels match ignoring case.
  // A label the contact already has - soft-deleted addresses included, since
  // the (contact_id, label) unique index counts them - is skipped with the
  // reason, as is a label repeated in the file.
  async importMany(
    rows: ContactAddressImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    const skipped: ImportSkippedRow[] = [];
    if (rows.length === 0) {
      return { created: 0, skipped };
    }

    const contactIds = new Set<string>();
    for (const row of rows) {
      contactIds.add(row.contactId);
    }

    const existing =
      await this.contactAddressRepository.findAllByContactIdsWithDeleted(
        [...contactIds],
        manager,
      );

    const existingByKey = new Map<string, ContactAddressEntity>();
    for (const address of existing) {
      existingByKey.set(this.importKey(address), address);
    }

    const seen = new Set<string>();
    const newRows: DeepPartial<ContactAddressEntity>[] = [];

    for (const [index, row] of rows.entries()) {
      const key = this.importKey(row);
      const existingAddress = existingByKey.get(key);

      if (seen.has(key)) {
        skipped.push({
          index,
          message: `An earlier row already adds the address label "${row.label}" for this contact.`,
        });
      } else if (existingAddress?.deletedAt != null) {
        skipped.push({
          index,
          message: `A deleted address with the label "${row.label}" exists for this contact.`,
        });
      } else if (existingAddress !== undefined) {
        skipped.push({
          index,
          message: `An address with the label "${row.label}" already exists for this contact.`,
        });
      } else {
        const { latitude, longitude, ...address } = row;
        newRows.push({
          ...address,
          location: createLocation(latitude, longitude),
        });
      }

      seen.add(key);
    }

    await this.contactAddressRepository.insertMany(newRows, manager);

    return { created: newRows.length, skipped };
  }

  // ====== Helper functions ======

  importKey(address: { contactId: string; label: string }) {
    return `${address.contactId}|${address.label.toLowerCase()}`;
  }

  checkDuplicateLabels(labels: string[]) {
    const duplicates = labels.filter(
      (label, index) => labels.indexOf(label) !== index,
    );

    if (duplicates.length > 0) {
      throw new BadRequestException(
        `Duplicate address labels in request: ${[...new Set(duplicates)].join(', ')}`,
      );
    }
  }

  async findAddressesForContact(
    contactId: string,
    addressIds: string[],
    manager?: EntityManager,
  ) {
    if (addressIds.length === 0) {
      return [];
    }

    const addresses = await this.contactAddressRepository.findManyForContact(
      contactId,
      addressIds,
      manager,
    );

    if (addresses.length !== new Set(addressIds).size) {
      throw new NotFoundException(
        'Some addresses were not found for this contact',
      );
    }

    return addresses;
  }

  async checkExistingAddress(
    dto: ContactAddressFindOne,
    ignoreId?: string,
    manager?: EntityManager,
  ) {
    const address = await this.contactAddressRepository.findOne(
      dto,
      ignoreId,
      manager,
    );

    if (address == null) {
      return;
    }

    if (address.deletedAt !== null) {
      throw new ConflictException(
        'A deleted address with same label exists for this contact',
      );
    }

    throw new ConflictException(
      'Address with same label already exists for this contact',
    );
  }
}
