import { ApiProperty, OmitType } from '@nestjs/swagger';

import { DistrictResponseWithoutAddressDto } from '@/school/districts/dto';
import { NumberField } from '@/shared/decorators';
import { SchoolResponseDto } from './response-school.dto';

export class SchoolPublicResponseDto extends OmitType(SchoolResponseDto, [
  'district',
]) {
  @NumberField({ description: 'open jobs of the school', example: 4 })
  openJobsCount: number;

  // null when the district is soft-deleted.
  @ApiProperty({ type: DistrictResponseWithoutAddressDto, nullable: true })
  district: DistrictResponseWithoutAddressDto | null;
}

export class SchoolPublicSummaryResponseDto {
  @NumberField({ description: 'listed (verified) schools', example: 14 })
  totalSchools: number;

  @NumberField({ description: 'open jobs at listed schools', example: 62 })
  totalOpenJobs: number;
}
