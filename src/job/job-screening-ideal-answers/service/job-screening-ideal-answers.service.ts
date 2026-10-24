import { Injectable } from '@nestjs/common';

import {
  CreateJobScreeningIdealAnswerDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';

@Injectable()
export class JobScreeningIdealAnswersService {
  create(_createJobScreeningIdealAnswerDto: CreateJobScreeningIdealAnswerDto) {
    return 'This action adds a new jobScreeningIdealAnswer';
  }

  findAll() {
    return `This action returns all jobScreeningIdealAnswers`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobScreeningIdealAnswer`;
  }

  update(
    id: string,
    _updateJobScreeningIdealAnswerDto: UpdateJobScreeningIdealAnswerDto,
  ) {
    return `This action updates a #${id} jobScreeningIdealAnswer`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobScreeningIdealAnswer`;
  }
}
