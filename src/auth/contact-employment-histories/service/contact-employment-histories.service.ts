import { Injectable } from '@nestjs/common';

import {
  CreateContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEmploymentHistoryRepository } from '@/auth/contact-employment-histories/repository';

@Injectable()
export class ContactEmploymentHistoriesService {
  constructor(
    private readonly contactEmploymentHistoryRepository: ContactEmploymentHistoryRepository,
  ) {}

  // Used by ResumeService.syncEmploymentHistories to check for rows already
  // present for a contact before appending parser-confirmed entries.
  findAllForContact(contactId: string) {
    return this.contactEmploymentHistoryRepository.findAllForContact(contactId);
  }

  // Used by ResumeService.syncEmploymentHistories — one INSERT for every
  // new employment history row instead of one per entry — distinct from
  // create() below (that one is the unimplemented CRUD-controller stub).
  bulkCreateRecords(
    data: Partial<ContactEmploymentHistoryEntity>[],
  ): Promise<void> {
    return this.contactEmploymentHistoryRepository.bulkCreate(data);
  }

  create(
    _createContactEmploymentHistoryDto: CreateContactEmploymentHistoryDto,
  ) {
    return 'This action adds a new contactEmploymentHistory';
  }

  findAll() {
    return `This action returns all contactEmploymentHistories`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactEmploymentHistory`;
  }

  update(
    id: number,
    _updateContactEmploymentHistoryDto: UpdateContactEmploymentHistoryDto,
  ) {
    return `This action updates a #${id} contactEmploymentHistory`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactEmploymentHistory`;
  }
}
