import { Injectable } from '@nestjs/common';

import {
  CreateJobEmploymentHistoryDto,
  UpdateJobEmploymentHistoryDto,
} from '@/job/job-employment-histories/dto';

@Injectable()
export class JobEmploymentHistoriesService {
  create(_createJobEmploymentHistoryDto: CreateJobEmploymentHistoryDto) {
    return 'This action adds a new jobEmploymentHistory';
  }

  findAll() {
    return `This action returns all jobEmploymentHistories`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobEmploymentHistory`;
  }

  update(
    id: string,
    _updateJobEmploymentHistoryDto: UpdateJobEmploymentHistoryDto,
  ) {
    return `This action updates a #${id} jobEmploymentHistory`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobEmploymentHistory`;
  }
}
