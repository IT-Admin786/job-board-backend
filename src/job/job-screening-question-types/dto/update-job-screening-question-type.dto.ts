import { PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTypeDto } from './create-job-screening-question-type.dto';

export class UpdateJobScreeningQuestionTypeDto extends PartialType(
  CreateJobScreeningQuestionTypeDto,
) {}
