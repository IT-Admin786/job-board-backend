import { OmitType } from '@nestjs/swagger';

import { FindApplicantsDto } from './find-applicants.dto';

// Same filters and sort as the applicants list, so navigation walks the
// list the employer is looking at; pagination doesn't apply.
export class FindApplicantNavigationDto extends OmitType(FindApplicantsDto, [
  'page',
  'limit',
] as const) {}
