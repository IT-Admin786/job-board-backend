import { Injectable } from '@nestjs/common';
import { CreateContactAddressDto } from '@/auth/contact-addresses/dto';
import { UpdateContactAddressDto } from '@/auth/contact-addresses/dto';

@Injectable()
export class ContactAddressesService {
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
