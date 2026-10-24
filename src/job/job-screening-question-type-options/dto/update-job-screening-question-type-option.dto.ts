import { PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTypeOptionDto } from './create-job-screening-question-type-option.dto';

export class UpdateJobScreeningQuestionTypeOptionDto extends PartialType(
  CreateJobScreeningQuestionTypeOptionDto,
) {}
