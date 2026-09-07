import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { JobCategoryResponseDto } from '@/job/job-categories/dto';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressResponseDto } from '@/school/addresses/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  managerId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  addressId: string;

  @ApiProperty({ example: 'Special Education Teacher' })
  title: string;

  @ApiProperty({
    example: 'We are looking for a passionate special education teacher.',
  })
  description: string;

  @ApiPropertyOptional({ example: 2 })
  noOfPositions: number | null;

  @ApiPropertyOptional({ example: 'https://example.com/apply' })
  applyFromUrl: string | null;

  @ApiPropertyOptional({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
  })
  locationType: JobLocationTypeEnum | null;

  @ApiPropertyOptional({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  contractType: JobContractTypeEnum | null;

  @ApiPropertyOptional({ example: 40000 })
  minPay: number | null;

  @ApiPropertyOptional({ example: 60000 })
  maxPay: number | null;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.MONTHLY,
  })
  showPayBy: JobPayCycleEnum | null;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
  })
  paymentCycle: JobPayCycleEnum | null;

  @ApiPropertyOptional({ example: false })
  urgentlyNeeded: boolean | null;

  @ApiProperty({ enum: JobStatusEnum, example: JobStatusEnum.PENDING })
  status: JobStatusEnum | null;

  @ApiPropertyOptional({ example: 40 })
  expectedHours: number | null;

  @ApiPropertyOptional({ example: '2026-08-01' })
  postedOn: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01' })
  expiresAt: Date | null;
}

export class JobManagerResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactId: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiPropertyOptional({ example: 'https://johndoe.com/profile' })
  profileUrl: string | null;
}

export class JobStaffManagerResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  staffId: string;

  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  lastName: string;

  @ApiPropertyOptional({
    example: 'https://everyspecialchild.com/staff/jane-smith',
  })
  profileUrl: string | null;
}

export class JobSimilarResponseDto extends JobResponseDto {
  @ApiProperty({ example: 'special-education-teacher' })
  slug: string;

  @ApiProperty({})
  address: AddressResponseDto;

  @ApiProperty({})
  school: SchoolResponseDto;
}

export class JobPublicDetailResponseDto extends JobResponseDto {
  @ApiProperty({ example: 'special-education-teacher' })
  slug: string;

  @ApiPropertyOptional({
    example: 'Assist students with individualized education plans.',
  })
  responsibilities: string | null;

  @ApiPropertyOptional({
    example: '4+ years of experience in special education.',
  })
  requirements: string | null;

  @ApiPropertyOptional({
    example: 'Experience with IEP software is a plus.',
  })
  preferredQualifications: string | null;

  @ApiPropertyOptional({
    example: 'Monday to Friday, 8 AM to 3 PM.',
  })
  workSchedule: string | null;

  @ApiPropertyOptional({
    example: 'Health insurance, paid time off, and retirement plan.',
  })
  benefits: string | null;

  @ApiProperty({})
  category: JobCategoryResponseDto;

  @ApiProperty({})
  address: AddressResponseDto;

  @ApiProperty({})
  school: SchoolResponseDto;

  @ApiPropertyOptional({})
  manager: JobManagerResponseDto | null;

  @ApiPropertyOptional({})
  staffManager: JobStaffManagerResponseDto | null;

  @ApiProperty({ type: [JobSimilarResponseDto] })
  similarJobs: JobSimilarResponseDto[];

  @ApiProperty({ example: 84 })
  applicantsCount: number;
}
