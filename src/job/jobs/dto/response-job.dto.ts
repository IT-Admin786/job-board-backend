import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { StaffResponseDto } from '@/auth/staffs/dto';
import { JobCategoryResponseDto } from '@/job/job-categories/dto';
import { JobProfileResponseDto } from '@/job/job-profiles/dto';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { SchoolResponseDto } from '@/school/schools/dto';
import { StringArrayField, StringField, UuidField } from '@/shared/decorators';
import { BaseAddressResponseDto, BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @StringField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  managerId?: string | null;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @StringField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  jobProfileId?: string | null;

  @UuidField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  addressId?: string | null;

  @ApiProperty({ example: 'Special Education Teacher' })
  title: string;

  @StringField({
    example: 'We are looking for a passionate special education teacher.',
    optional: true,
  })
  description?: string | null;

  @ApiPropertyOptional({ example: 2 })
  noOfPositions?: number | null;

  @ApiPropertyOptional({ example: 'https://example.com/apply' })
  applyFromUrl?: string | null;

  @ApiPropertyOptional({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
  })
  locationType?: JobLocationTypeEnum | null;

  @ApiPropertyOptional({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  contractType?: JobContractTypeEnum | null;

  @ApiPropertyOptional({ example: 40000 })
  minPay?: number | null;

  @ApiPropertyOptional({ example: 60000 })
  maxPay?: number | null;

  @ApiPropertyOptional({
    enum: JobShowPayByEnum,
    example: JobShowPayByEnum.HOURLY,
  })
  showPayBy?: JobShowPayByEnum | null;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
  })
  paymentCycle?: JobPayCycleEnum | null;

  @ApiPropertyOptional({ example: false })
  urgentlyNeeded?: boolean | null;

  @ApiProperty({ enum: JobStatusEnum, example: JobStatusEnum.PENDING })
  status?: JobStatusEnum | null;

  @ApiPropertyOptional({ example: 40 })
  expectedHours?: number | null;

  @ApiPropertyOptional({ example: '2026-08-01' })
  postedOn?: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01' })
  expiresAt?: Date | null;

  @ApiPropertyOptional({
    example: 'Assist students with individualized education plans.',
  })
  responsibilities?: string | null;

  @ApiPropertyOptional({
    example: '4+ years of experience in special education.',
  })
  requirements?: string | null;

  @ApiPropertyOptional({
    example: 'Experience with IEP software is a plus.',
  })
  preferredQualifications?: string | null;

  @ApiPropertyOptional({
    example: 'Monday to Friday, 8 AM to 3 PM.',
  })
  workSchedule?: string | null;

  @ApiPropertyOptional({
    example: 'Health insurance, paid time off, and retirement plan.',
  })
  benefits?: string | null;
  @ApiProperty({ example: 'special-education-teacher' })
  slug: string;

  @ApiProperty()
  category: JobCategoryResponseDto;

  @ApiPropertyOptional()
  profile?: JobProfileResponseDto | null;

  @ApiProperty()
  address: Omit<BaseAddressResponseDto, 'label'>;

  @ApiProperty()
  school: SchoolResponseDto;

  @ApiProperty()
  staffManager: StaffResponseDto;

  @ApiProperty()
  manager: ContactResponseDto;
}

export class JobConflictResponseDto {
  @ApiPropertyOptional({ type: JobResponseDto, nullable: true })
  foundJob: JobResponseDto | null;

  @StringArrayField({
    example: ['special-education-teacher', 'teacher-education'],
    optional: true,
  })
  availableSlugs?: string[];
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
