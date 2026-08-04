import { Injectable } from '@nestjs/common';

import {
  CreateContactLanguageDto,
  UpdateContactLanguageDto,
} from '@/auth/contact-languages/dto';

@Injectable()
export class ContactLanguagesService {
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
