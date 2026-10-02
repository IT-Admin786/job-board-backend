import { PartialType } from '@nestjs/swagger';

import { CreatePublicJobEmploymentHistoryDto } from './create-public-job-employment-history.dto';

export class UpdatePublicJobEmploymentHistoryDto extends PartialType(
  CreatePublicJobEmploymentHistoryDto,
) {}
