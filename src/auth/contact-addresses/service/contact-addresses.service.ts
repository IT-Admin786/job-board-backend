import { Injectable } from '@nestjs/common';

import {
  CreateContactAddressDto,
  ResumeAddressFieldsDto,
  UpdateContactAddressDto,
} from '@/auth/contact-addresses/dto';
import { ContactAddressRepository } from '@/auth/contact-addresses/repository';

@Injectable()
export class ContactAddressesService {
  constructor(
    private readonly contactAddressRepository: ContactAddressRepository,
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

  create(_createContactAddressDto: CreateContactAddressDto) {
    return 'This action adds a new contactAddress';
  }

  findAll() {
    return `This action returns all contactAddresses`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactAddress`;
  }

  update(id: number, _updateContactAddressDto: UpdateContactAddressDto) {
    return `This action updates a #${id} contactAddress`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactAddress`;
  }
}
