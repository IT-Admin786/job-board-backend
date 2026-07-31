import { Injectable } from '@nestjs/common';

import {
  CreateContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
} from '@/auth/contact-employment-histories/dto';

@Injectable()
export class ContactEmploymentHistoriesService {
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
