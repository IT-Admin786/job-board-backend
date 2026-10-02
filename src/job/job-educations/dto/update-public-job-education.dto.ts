import { PartialType } from '@nestjs/swagger';

import { CreateJobEducationDto } from './create-job-education.dto';

export class UpdatePublicJobEducationDto extends PartialType(
  CreateJobEducationDto,
) {}
