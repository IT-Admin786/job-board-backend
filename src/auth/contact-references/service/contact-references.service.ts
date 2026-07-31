import { Injectable } from '@nestjs/common';

import {
  CreateContactReferenceDto,
  UpdateContactReferenceDto,
} from '@/auth/contact-references/dto';

@Injectable()
export class ContactReferencesService {
  create(_createContactReferenceDto: CreateContactReferenceDto) {
    return 'This action adds a new contactReference';
  }

  findAll() {
    return `This action returns all contactReferences`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactReference`;
  }

  update(id: number, _updateContactReferenceDto: UpdateContactReferenceDto) {
    return `This action updates a #${id} contactReference`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactReference`;
  }
}
