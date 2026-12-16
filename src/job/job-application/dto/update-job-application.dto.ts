import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobApplicationDto } from './create-job-application.dto';

export class UpdateJobApplicationDto extends PartialType(
  OmitType(CreateJobApplicationDto, ['jobId'] as const),
  // An omitted field is kept; an explicit null is validated, so rejected.
  { skipNullProperties: false },
) {}
