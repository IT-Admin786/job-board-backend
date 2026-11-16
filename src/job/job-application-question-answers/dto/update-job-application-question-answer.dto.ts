import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobApplicationQuestionAnswerDto } from './create-job-application-question-answer.dto';

export class UpdateJobApplicationQuestionAnswerDto extends PartialType(
  OmitType(CreateJobApplicationQuestionAnswerDto, [
    'jobApplicationId',
    'jobScreeningQuestionId',
  ] as const),
) {}
