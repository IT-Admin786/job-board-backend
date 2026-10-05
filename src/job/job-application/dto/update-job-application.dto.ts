import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobApplicationDto } from './create-job-application.dto';

export class UpdateJobApplicationDto extends PartialType(
  OmitType(CreateJobApplicationDto, ['jobId'] as const),
) {}
