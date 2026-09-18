import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';

@Injectable()
export class ContactEmploymentHistoryRepository {
  constructor(
    @InjectRepository(ContactEmploymentHistoryEntity, 'postgres')
    private readonly repository: Repository<ContactEmploymentHistoryEntity>,
  ) {}

  findAllForContact(contactId: string) {
    return this.repository.find({ where: { contactId } });
  }

  create(data: Partial<ContactEmploymentHistoryEntity>) {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }
}
