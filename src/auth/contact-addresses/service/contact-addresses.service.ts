import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateContactAddressDto,
  FindContactAddressDto,
  ResumeAddressFieldsDto,
  UpdateContactAddressDto,
} from '@/auth/contact-addresses/dto';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';
import { ContactAddressFindOne } from '@/auth/contact-addresses/types';
import { ContactsService } from '@/auth/contacts/service';
import { createLocation } from '@/shared/utils';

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
      !fields.city &&
      !fields.state &&
      !fields.country &&
      !fields.postalCode
    ) {
      return;
    }

    const address =
      await this.contactAddressRepository.findOneForContact(contactId);
    if (!address) return;

    if (fields.city) address.city = fields.city;
    if (fields.state) address.state = fields.state;
    if (fields.country) address.country = fields.country;
    if (fields.postalCode) address.zipCode = fields.postalCode;

    await this.contactAddressRepository.save(address);
  }

  async findAll(dto: FindContactAddressDto) {
    const [addresses, total] = await this.contactAddressRepository.findAll(dto);

    return { data: addresses, total };
  }

  async findById(contactAddressId: string) {
    const address =
      await this.contactAddressRepository.findById(contactAddressId);

    if (!address) {
      throw new NotFoundException('Contact address not found');
    }

    return address;
  }

  async create(dto: CreateContactAddressDto) {
    const { latitude, longitude, ...addressDto } = dto;

    await this.contactsService.findOneById(dto.contactId);
    await this.checkExistingAddress({
      contactId: dto.contactId,
      label: dto.label,
    });

    return this.contactAddressRepository.create({
      ...addressDto,
      location: createLocation(latitude, longitude),
    });
  }

  // The location only changes when both coordinates are sent, so omitting
  // them keeps the current one.
  async update(contactAddressId: string, dto: UpdateContactAddressDto) {
    const { latitude, longitude, ...addressDto } = dto;

    const address = await this.findById(contactAddressId);

    if (dto.label && dto.label !== address.label) {
      await this.checkExistingAddress(
        { contactId: address.contactId, label: dto.label },
        contactAddressId,
      );
    }

    const location = createLocation(latitude, longitude);

    return this.contactAddressRepository.update(address, {
      ...addressDto,
      ...(location && { location }),
    });
  }

  async delete(contactAddressId: string) {
    await this.findById(contactAddressId);

    return this.contactAddressRepository.delete(contactAddressId);
  }

  // ====== Helper functions ======

  async checkExistingAddress(dto: ContactAddressFindOne, ignoreId?: string) {
    const address = await this.contactAddressRepository.findOne(dto, ignoreId);

    if (!address) return;

    if (address.deletedAt) {
      throw new ConflictException(
        'A deleted address with same label exists for this contact',
      );
    }

    throw new ConflictException(
      'Address with same label already exists for this contact',
    );
  }
}
