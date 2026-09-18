import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactLanguageEntity } from '@/auth/contact-languages/entity';

@Injectable()
export class ContactLanguageRepository {
  constructor(
    @InjectRepository(ContactLanguageEntity, 'postgres')
    private readonly repository: Repository<ContactLanguageEntity>,
  ) {}

  findAllForContact(contactId: string) {
    return this.repository.find({ where: { contactId } });
  }

  create(data: Partial<ContactLanguageEntity>) {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }
}
