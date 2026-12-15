import { PickType } from '@nestjs/swagger';

import { FindApplicantsDto } from './find-applicants.dto';

export class FindApplicantLocationsDto extends PickType(FindApplicantsDto, [
  'jobId',
] as const) {}
