import { Injectable } from '@nestjs/common';

import {
  CreateContactLanguageDto,
  UpdateContactLanguageDto,
} from '@/auth/contact-languages/dto';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactLanguageRepository } from '@/auth/contact-languages/repository';

@Injectable()
export class ContactLanguagesService {
  constructor(
    private readonly contactLanguageRepository: ContactLanguageRepository,
  ) {}

  // Used by ResumeService.syncLanguages to check for rows already present
  // for a contact before appending parser-confirmed entries.
  findAllForContact(contactId: string) {
    return this.contactLanguageRepository.findAllForContact(contactId);
  }

  // Used by ResumeService.syncLanguages — one INSERT for every new
  // contact-language row instead of one per language — distinct from
  // create() below (that one is the unimplemented CRUD-controller stub).
  bulkCreateRecords(data: Partial<ContactLanguageEntity>[]): Promise<void> {
    return this.contactLanguageRepository.bulkCreate(data);
  }

  create(_createContactLanguageDto: CreateContactLanguageDto) {
    return 'This action adds a new contactLanguage';
  }

  findAll() {
    return `This action returns all contactLanguages`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactLanguage`;
  }

  update(id: number, _updateContactLanguageDto: UpdateContactLanguageDto) {
    return `This action updates a #${id} contactLanguage`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactLanguage`;
  }
}
