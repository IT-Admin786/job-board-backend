import { PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionCustomOptionDto } from './create-job-screening-question-custom-option.dto';

export class UpdateJobScreeningQuestionCustomOptionDto extends PartialType(
  CreateJobScreeningQuestionCustomOptionDto,
) {}
