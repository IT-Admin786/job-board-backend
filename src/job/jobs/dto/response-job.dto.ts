import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { StaffResponseDto } from '@/auth/staffs/dto';
import { JobCategoryResponseDto } from '@/job/job-categories/dto';
import { JobProfileResponseDto } from '@/job/job-profiles/dto';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressResponseDto } from '@/school/addresses/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @StringField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  managerId?: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @StringField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  jobProfileId?: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  addressId: string;

  @ApiProperty({ example: 'Special Education Teacher' })
  title: string;

  @StringField({
    example: 'We are looking for a passionate special education teacher.',
    optional: true,
  })
  description?: string;

  @ApiPropertyOptional({ example: 2 })
  noOfPositions?: number;

  @ApiPropertyOptional({ example: 'https://example.com/apply' })
  applyFromUrl?: string;

  @ApiPropertyOptional({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
  })
  locationType?: JobLocationTypeEnum;

  @ApiPropertyOptional({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  contractType?: JobContractTypeEnum;

  @ApiPropertyOptional({ example: 40000 })
  minPay?: number;

  @ApiPropertyOptional({ example: 60000 })
  maxPay?: number;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.MONTHLY,
  })
  showPayBy?: JobPayCycleEnum;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
  })
  paymentCycle?: JobPayCycleEnum;

  @ApiPropertyOptional({ example: false })
  urgentlyNeeded?: boolean;

  @ApiProperty({ enum: JobStatusEnum, example: JobStatusEnum.PENDING })
  status?: JobStatusEnum;

  @ApiPropertyOptional({ example: 40 })
  expectedHours?: number;

  @ApiPropertyOptional({ example: '2026-08-01' })
  postedOn?: Date;

  @ApiPropertyOptional({ example: '2026-09-01' })
  expiresAt?: Date;

  @ApiPropertyOptional({
    example: 'Assist students with individualized education plans.',
  })
  responsibilities?: string;

  @ApiPropertyOptional({
    example: '4+ years of experience in special education.',
  })
  requirements?: string;

  @ApiPropertyOptional({
    example: 'Experience with IEP software is a plus.',
  })
  preferredQualifications?: string;

  @ApiPropertyOptional({
    example: 'Monday to Friday, 8 AM to 3 PM.',
  })
  workSchedule?: string;

  @ApiPropertyOptional({
    example: 'Health insurance, paid time off, and retirement plan.',
  })
  benefits?: string;
  @ApiProperty({ example: 'special-education-teacher' })
  slug: string;

  @ApiProperty()
  category: JobCategoryResponseDto;

  @ApiPropertyOptional()
  profile?: JobProfileResponseDto;

  @ApiProperty()
  address: AddressResponseDto;

  @ApiProperty()
  school: SchoolResponseDto;

  @ApiProperty()
  staffManager: StaffResponseDto;

  @ApiProperty()
  manager: ContactResponseDto;
}

class JobResponseOmit extends OmitType(JobResponseDto, [
  'manager',
  'staffManager',
]) {}
export class JobPublicDetailResponseDto extends JobResponseOmit {
  @ApiProperty({ type: [JobResponseOmit] })
  similarJobs: JobResponseOmit[];

  @ApiProperty({ example: 84 })
  applicantsCount: number;
}
