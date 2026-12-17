import { OmitType } from '@nestjs/swagger';

import { FindApplicantNavigationDto } from './find-applicant-navigation.dto';

// Same filters as the applicants list; sort and pagination don't apply.
export class FindApplicantFilterCountsDto extends OmitType(
  FindApplicantNavigationDto,
  ['sortBy', 'sortOrder'] as const,
) {}
