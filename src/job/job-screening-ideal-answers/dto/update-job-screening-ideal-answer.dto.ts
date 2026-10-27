import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningIdealAnswerDto } from './create-job-screening-ideal-answer.dto';

export class UpdateJobScreeningIdealAnswerDto extends PartialType(
  OmitType(CreateJobScreeningIdealAnswerDto, [
    'jobScreeningQuestionId',
  ] as const),
) {}
