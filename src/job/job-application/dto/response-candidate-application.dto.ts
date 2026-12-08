import { ApiProperty, PickType } from '@nestjs/swagger';

import { JobResponseDto } from '@/job/jobs/dto';
import { JobApplicationStatusEnum } from '@/job/types';
import { AddressResponseDto } from '@/school/addresses/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { NumberField } from '@/shared/decorators';
import { JobApplicationResponseDto } from './response-job-application.dto';

export class CandidateApplicationSchoolResponseDto extends PickType(
  SchoolResponseDto,
  ['schoolId', 'name', 'slug', 'logoUrl'] as const,
) {}

export class CandidateApplicationAddressResponseDto extends PickType(
  AddressResponseDto,
  ['addressId', 'city', 'state', 'stateCode'] as const,
) {}

export class CandidateApplicationJobResponseDto extends PickType(
  JobResponseDto,
  ['jobId', 'title', 'slug', 'locationType', 'status'] as const,
) {
  @ApiProperty({
    type: CandidateApplicationSchoolResponseDto,
    nullable: true,
  })
  school: CandidateApplicationSchoolResponseDto | null;

  @ApiProperty({
    type: CandidateApplicationAddressResponseDto,
    nullable: true,
  })
  address: CandidateApplicationAddressResponseDto | null;
}

export class CandidateApplicationResponseDto extends PickType(
  JobApplicationResponseDto,
  ['jobApplicationId', 'jobId', 'status', 'appliedAt', 'updatedAt'] as const,
) {
  @ApiProperty({ type: CandidateApplicationJobResponseDto })
  job: CandidateApplicationJobResponseDto;
}

export class CandidateApplicationStatusCountsResponseDto {
  @NumberField({ description: 'every application except drafts', example: 18 })
  all: number;

  @NumberField({ example: 5 })
  [JobApplicationStatusEnum.APPLIED]: number;

  @NumberField({ example: 4 })
  [JobApplicationStatusEnum.SHORTLISTED]: number;

  @NumberField({ example: 2 })
  [JobApplicationStatusEnum.HIRED]: number;

  @NumberField({ example: 4 })
  [JobApplicationStatusEnum.REJECTED]: number;
}
