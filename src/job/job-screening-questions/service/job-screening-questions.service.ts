import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningQuestionDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';

@Injectable()
export class JobScreeningQuestionsService {
  create(_createJobScreeningQuestionDto: CreateJobScreeningQuestionDto) {
    return 'This action adds a new jobScreeningQuestion';
  }

  findAll() {
    return `This action returns all jobScreeningQuestions`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningQuestion`;
  }

  update(
    id: string,
    _updateJobScreeningQuestionDto: UpdateJobScreeningQuestionDto,
  ) {
    return `This action updates a #${id} jobScreeningQuestion`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningQuestion`;
  }
}
