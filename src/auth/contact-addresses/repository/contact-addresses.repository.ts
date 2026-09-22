import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';

@Injectable()
export class ContactAddressRepository {
  constructor(
    @InjectRepository(ContactAddressEntity, 'postgres')
    private readonly repository: Repository<ContactAddressEntity>,
  ) {}

  findOneForContact(contactId: string) {
    return this.repository.findOne({ where: { contactId } });
  }

  save(address: ContactAddressEntity) {
    return this.repository.save(address);
  }
}
