import { PartialType } from '@nestjs/swagger';

import { CreateJobProfileScreeningQuestionDto } from './create-job-profile-screening-question.dto';

export class UpdateJobProfileScreeningQuestionDto extends PartialType(
  CreateJobProfileScreeningQuestionDto,
) {}
