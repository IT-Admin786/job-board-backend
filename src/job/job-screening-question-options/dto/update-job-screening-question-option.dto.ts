import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionOptionDto } from './create-job-screening-question-option.dto';

export class UpdateJobScreeningQuestionOptionDto extends PartialType(
  OmitType(CreateJobScreeningQuestionOptionDto, [
    'jobScreeningQuestionId',
  ] as const),
) {}
