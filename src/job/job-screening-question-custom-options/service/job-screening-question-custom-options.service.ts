import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningQuestionCustomOptionDto,
  UpdateJobScreeningQuestionCustomOptionDto,
} from '@/job/job-screening-question-custom-options/dto';

@Injectable()
export class JobScreeningQuestionCustomOptionsService {
  create(
    _createJobScreeningQuestionCustomOptionDto: CreateJobScreeningQuestionCustomOptionDto,
  ) {
    return 'This action adds a new jobScreeningQuestionCustomOption';
  }

  findAll() {
    return `This action returns all jobScreeningQuestionCustomOptions`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningQuestionCustomOption`;
  }

  update(
    id: string,
    _updateJobScreeningQuestionCustomOptionDto: UpdateJobScreeningQuestionCustomOptionDto,
  ) {
    return `This action updates a #${id} jobScreeningQuestionCustomOption`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningQuestionCustomOption`;
  }
}
