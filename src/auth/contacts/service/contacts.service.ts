import { Injectable } from '@nestjs/common';
import { CreateContactDto } from '@/auth/contacts/dto/create-contact.dto';
import { UpdateContactDto } from '@/auth/contacts/dto/update-contact.dto';

@Injectable()
export class ContactsService {
  create(_createContactDto: CreateContactDto) {
    return 'This action adds a new contact';
  }

  findAll() {
    return `This action returns all contacts`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contact`;
  }

  update(id: number, _updateContactDto: UpdateContactDto) {
    return `This action updates a #${id} contact`;
  }

  remove(id: number) {
    return `This action removes a #${id} contact`;
  }
}
