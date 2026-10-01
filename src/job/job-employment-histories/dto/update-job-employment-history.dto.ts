import { PartialType } from '@nestjs/swagger';

import { CreateJobEmploymentHistoryDto } from './create-job-employment-history.dto';

export class UpdateJobEmploymentHistoryDto extends PartialType(
  CreateJobEmploymentHistoryDto,
) {}
