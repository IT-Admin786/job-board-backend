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

  // Single multi-row INSERT for every new employment-history row at once
  // (see ResumeService.syncEmploymentHistories). No ON CONFLICT clause is
  // needed here — this table has no unique constraint of its own; duplicate
  // prevention is entirely the caller's responsibility (it filters the list
  // against existing rows before calling this).
  async bulkCreate(
    data: Partial<ContactEmploymentHistoryEntity>[],
  ): Promise<void> {
    if (data.length === 0) return;

    await this.repository.insert(data);
  }
}
