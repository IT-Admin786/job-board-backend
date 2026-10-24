import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningQuestionTypeDto,
  UpdateJobScreeningQuestionTypeDto,
} from '@/job/job-screening-question-types/dto';

@Injectable()
export class JobScreeningQuestionTypesService {
  create(
    _createJobScreeningQuestionTypeDto: CreateJobScreeningQuestionTypeDto,
  ) {
    return 'This action adds a new jobScreeningQuestionType';
  }

  findAll() {
    return `This action returns all jobScreeningQuestionTypes`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningQuestionType`;
  }

  update(
    id: string,
    _updateJobScreeningQuestionTypeDto: UpdateJobScreeningQuestionTypeDto,
  ) {
    return `This action updates a #${id} jobScreeningQuestionType`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningQuestionType`;
  }
}
