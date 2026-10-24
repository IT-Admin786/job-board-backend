import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningQuestionOptionDto,
  UpdateJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';

@Injectable()
export class JobScreeningQuestionOptionsService {
  create(
    _createJobScreeningQuestionOptionDto: CreateJobScreeningQuestionOptionDto,
  ) {
    return 'This action adds a new jobScreeningQuestionOption';
  }

  findAll() {
    return `This action returns all jobScreeningQuestionOptions`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningQuestionOption`;
  }

  update(
    id: string,
    _updateJobScreeningQuestionOptionDto: UpdateJobScreeningQuestionOptionDto,
  ) {
    return `This action updates a #${id} jobScreeningQuestionOption`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningQuestionOption`;
  }
}
