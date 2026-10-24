import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningQuestionTypeOptionDto,
  UpdateJobScreeningQuestionTypeOptionDto,
} from '@/job/job-screening-question-type-options/dto';

@Injectable()
export class JobScreeningQuestionTypeOptionsService {
  create(
    _createJobScreeningQuestionTypeOptionDto: CreateJobScreeningQuestionTypeOptionDto,
  ) {
    return 'This action adds a new jobScreeningQuestionTypeOption';
  }

  findAll() {
    return `This action returns all jobScreeningQuestionTypeOptions`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningQuestionTypeOption`;
  }

  update(
    id: string,
    _updateJobScreeningQuestionTypeOptionDto: UpdateJobScreeningQuestionTypeOptionDto,
  ) {
    return `This action updates a #${id} jobScreeningQuestionTypeOption`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningQuestionTypeOption`;
  }
}
