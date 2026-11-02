import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DeepPartial, EntityManager } from 'typeorm';

import {
  CreateContactReferenceDto,
  DeleteManyContactReferencesDto,
  FindContactReferenceDto,
  UpdateContactReferenceDto,
  UpsertManyContactReferencesDto,
} from '@/auth/contact-references/dto';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { ContactReferenceRepository } from '@/auth/contact-references/repository';
import {
  ContactReferenceFindDuplicates,
  ContactReferenceImport,
} from '@/auth/contact-references/types';
import { ContactsService } from '@/auth/contacts/service';
import { ImportWriteResult } from '@/shared/types';
import { createLocation } from '@/shared/utils';

@Injectable()
export class ContactReferencesService {
  constructor(
    private readonly contactReferenceRepository: ContactReferenceRepository,
    private readonly contactsService: ContactsService,
  ) {}

  async findAll(dto: FindContactReferenceDto) {
    const [references, total] =
      await this.contactReferenceRepository.findAll(dto);

    return { data: references, total };
  }

  async findById(contactReferenceId: string) {
    const reference =
      await this.contactReferenceRepository.findById(contactReferenceId);

    if (!reference) {
      throw new NotFoundException('Contact reference not found');
    }

    return reference;
  }

  // A soft-deleted reference with the same email or mobile is brought back
  // with the new data, since its row still holds the unique index.
  async create(dto: CreateContactReferenceDto) {
    const { latitude, longitude, ...referenceDto } = dto;

    await this.contactsService.findOneById(dto.contactId);
    this.checkDateRange(dto.fromDate, dto.toDate);

    const duplicates = await this.contactReferenceRepository.findDuplicates({
      contactId: dto.contactId,
      email: dto.email,
      mobile: dto.mobile,
    });

    const liveDuplicate = duplicates.find((reference) => !reference.deletedAt);

    if (liveDuplicate) {
      this.throwDuplicateConflict(liveDuplicate, dto);
    }

    if (duplicates.length > 1) {
      throw new ConflictException(
        'Deleted references with same email or mobile exist for this contact',
      );
    }

    const location = createLocation(latitude, longitude);

    const [deletedDuplicate] = duplicates;

    if (deletedDuplicate) {
      await this.contactReferenceRepository.restore(
        deletedDuplicate.contactReferenceId,
      );

      const reference = await this.findById(
        deletedDuplicate.contactReferenceId,
      );

      return this.contactReferenceRepository.update(reference, {
        ...referenceDto,
        location,
      });
    }

    return this.contactReferenceRepository.create({
      ...referenceDto,
      location,
    });
  }

  // The location only changes when both coordinates are sent, so omitting
  // them keeps the current one.
  async update(contactReferenceId: string, dto: UpdateContactReferenceDto) {
    const { latitude, longitude, ...referenceDto } = dto;

    const reference = await this.findById(contactReferenceId);

    this.checkDateRange(
      dto.fromDate ?? reference.fromDate,
      dto.toDate ?? reference.toDate,
    );

    const email =
      dto.email && dto.email !== reference.email ? dto.email : undefined;
    const mobile =
      dto.mobile && dto.mobile !== reference.mobile ? dto.mobile : undefined;

    if (email || mobile) {
      const [duplicate] = await this.contactReferenceRepository.findDuplicates(
        { contactId: reference.contactId, email, mobile },
        contactReferenceId,
      );

      if (duplicate) {
        this.throwDuplicateConflict(duplicate, { email, mobile });
      }
    }

    const location = createLocation(latitude, longitude);

    return this.contactReferenceRepository.update(reference, {
      ...referenceDto,
      ...(location && { location }),
    });
  }

  // Creates rows without an id and replaces rows with one, all in one
  // transaction, then returns the contact's full list. A new item matching
  // one soft-deleted reference by email or mobile brings that row back.
  async upsertMany({ contactId, references }: UpsertManyContactReferencesDto) {
    await this.contactsService.findOneById(contactId);

    const referenceIds: string[] = [];
    const emails: string[] = [];
    const mobiles: string[] = [];

    references.forEach((reference, index) => {
      this.checkDateRange(
        reference.fromDate,
        reference.toDate,
        `Reference ${index + 1}: `,
      );

      if (reference.contactReferenceId)
        referenceIds.push(reference.contactReferenceId);
      emails.push(reference.email);
      mobiles.push(reference.mobile);
    });

    this.checkDuplicateValues(emails, 'email');
    this.checkDuplicateValues(mobiles, 'mobile');

    const existingReferences = await this.findReferencesForContact(
      contactId,
      referenceIds,
    );
    const holders =
      await this.contactReferenceRepository.findHoldersOfEmailsOrMobiles(
        contactId,
        emails,
        mobiles,
      );

    const batchIds = new Set(referenceIds);
    const existingReferencesById = new Map(
      existingReferences.map((reference) => [
        reference.contactReferenceId,
        reference,
      ]),
    );
    const restoreIds = new Set<string>();

    const entities = references.map((item) => {
      const { contactReferenceId, latitude, longitude, ...reference } = item;
      const location = createLocation(latitude, longitude);
      const matches = holders.filter(
        (holder) =>
          holder.contactReferenceId !== contactReferenceId &&
          (holder.email === item.email || holder.mobile === item.mobile),
      );

      const liveMatch = matches.find(
        (holder) =>
          !holder.deletedAt && !batchIds.has(holder.contactReferenceId),
      );

      if (liveMatch) {
        this.throwDuplicateConflict(liveMatch, item);
      }

      const deletedMatches = matches.filter((holder) => holder.deletedAt);
      const existingReference =
        contactReferenceId && existingReferencesById.get(contactReferenceId);

      if (existingReference) {
        if (deletedMatches.length > 0) {
          this.throwDuplicateConflict(deletedMatches[0], item);
        }

        return this.contactReferenceRepository.assign(existingReference, {
          ...reference,
          ...(location && { location }),
        });
      }

      if (deletedMatches.length > 1) {
        throw new ConflictException(
          'Deleted references with same email or mobile exist for this contact',
        );
      }

      const [deletedMatch] = deletedMatches;

      if (deletedMatch) {
        if (restoreIds.has(deletedMatch.contactReferenceId)) {
          throw new ConflictException(
            'Two references match the same deleted reference',
          );
        }

        restoreIds.add(deletedMatch.contactReferenceId);
        deletedMatch.deletedAt = null;

        return this.contactReferenceRepository.assign(deletedMatch, {
          ...reference,
          location,
        });
      }

      return this.contactReferenceRepository.build({
        ...reference,
        contactId,
        location,
      });
    });

    await this.contactReferenceRepository.saveMany(entities, [...restoreIds]);

    return this.contactReferenceRepository.findAllForContact(contactId);
  }

  async deleteManyForContact({
    contactId,
    contactReferenceIds,
  }: DeleteManyContactReferencesDto) {
    await this.findReferencesForContact(contactId, contactReferenceIds);

    return this.contactReferenceRepository.deleteMany(contactReferenceIds);
  }

  async delete(contactReferenceId: string) {
    await this.findById(contactReferenceId);

    return this.contactReferenceRepository.delete(contactReferenceId);
  }

  // Bulk contact import (see ContactsImporter). A reference is
  // the same one when its email (ignoring case) or mobile matches. One the
  // contact had removed is restored with the file's values; one it already
  // has is left as it is.
  async importMany(
    rows: ContactReferenceImport[],
    manager: EntityManager,
  ): Promise<ImportWriteResult> {
    if (rows.length === 0) return { inserted: 0, restored: 0 };

    const contactIds = new Set<string>();
    for (const row of rows) {
      contactIds.add(row.contactId);
    }

    const existing =
      await this.contactReferenceRepository.findAllByContactIdsWithDeleted(
        [...contactIds],
        manager,
      );

    const existingByEmail = new Map<string, ContactReferenceEntity>();
    const existingByMobile = new Map<string, ContactReferenceEntity>();
    for (const reference of existing) {
      existingByEmail.set(this.emailKey(reference), reference);
      existingByMobile.set(this.mobileKey(reference), reference);
    }

    const seen = new Set<string>();
    const newRows: DeepPartial<ContactReferenceEntity>[] = [];
    const restoredRows: ContactReferenceEntity[] = [];

    for (const row of rows) {
      const emailKey = this.emailKey(row);
      const mobileKey = this.mobileKey(row);
      if (seen.has(emailKey) || seen.has(mobileKey)) continue;
      seen.add(emailKey).add(mobileKey);

      const byEmail = existingByEmail.get(emailKey);
      const byMobile = existingByMobile.get(mobileKey);
      // Email and mobile belong to two different references: skipped rather
      // than guessing which one is meant.
      if (byEmail && byMobile && byEmail !== byMobile) continue;

      const { latitude, longitude, ...reference } = row;
      const location = createLocation(latitude, longitude);
      const existingReference = byEmail ?? byMobile;

      if (!existingReference) {
        newRows.push({ ...reference, location });
      } else if (existingReference.deletedAt) {
        restoredRows.push(
          Object.assign(existingReference, reference, {
            ...(location && { location }),
            deletedAt: null,
          }),
        );
      }
    }

    await this.contactReferenceRepository.insertMany(newRows, manager);
    await this.contactReferenceRepository.restoreMany(restoredRows, manager);

    return { inserted: newRows.length, restored: restoredRows.length };
  }

  // ====== Helper functions ======

  emailKey(reference: { contactId: string; email: string }) {
    return `${reference.contactId}|${reference.email.toLowerCase()}`;
  }

  mobileKey(reference: { contactId: string; mobile: string }) {
    return `${reference.contactId}|${reference.mobile}`;
  }

  checkDateRange(
    fromDate: string | Date,
    toDate: string | Date,
    messagePrefix = '',
  ) {
    if (new Date(toDate) < new Date(fromDate)) {
      throw new BadRequestException(
        `${messagePrefix}To date must be on or after from date`,
      );
    }
  }

  checkDuplicateValues(values: string[], field: 'email' | 'mobile') {
    const duplicates = values.filter(
      (value, index) => values.indexOf(value) !== index,
    );

    if (duplicates.length) {
      throw new BadRequestException(
        `Duplicate ${field} in request: ${[...new Set(duplicates)].join(', ')}`,
      );
    }
  }

  async findReferencesForContact(contactId: string, referenceIds: string[]) {
    if (referenceIds.length === 0) return [];

    const references = await this.contactReferenceRepository.findManyForContact(
      contactId,
      referenceIds,
    );

    if (references.length !== new Set(referenceIds).size) {
      throw new NotFoundException(
        'Some references were not found for this contact',
      );
    }

    return references;
  }

  throwDuplicateConflict(
    duplicate: ContactReferenceEntity,
    dto: Omit<ContactReferenceFindDuplicates, 'contactId'>,
  ): never {
    const field = duplicate.email === dto.email ? 'email' : 'mobile';
    const deleted = duplicate.deletedAt ? 'A deleted reference' : 'Reference';

    throw new ConflictException(
      `${deleted} with same ${field} already exists for this contact`,
    );
  }
}
