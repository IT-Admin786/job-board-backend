import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionDto } from './create-job-screening-question.dto';

export class UpdateJobScreeningQuestionDto extends PartialType(
  OmitType(CreateJobScreeningQuestionDto, ['jobId'] as const),
) {}
