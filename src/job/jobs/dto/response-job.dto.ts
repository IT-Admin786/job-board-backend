import { ApiProperty, OmitType } from '@nestjs/swagger';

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
import { AddressResponseDto } from '@/school/addresses/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @ApiProperty({
    type: String,
    format: 'uuid',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  managerId: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  staffManagerId: string | null;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @ApiProperty({
    type: String,
    format: 'uuid',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  addressId: string | null;

  @ApiProperty({ example: 'Special Education Teacher' })
  title: string;

  @ApiProperty({ example: 'special-education-teacher' })
  slug: string;

  @ApiProperty({
    type: String,
    example: 'We are looking for a passionate special education teacher.',
    nullable: true,
  })
  description: string | null;

  @ApiProperty({
    type: String,
    example: 'Assist students with individualized education plans.',
    nullable: true,
  })
  responsibilities: string | null;

  @ApiProperty({
    type: String,
    example: '4+ years of experience in special education.',
    nullable: true,
  })
  requirements: string | null;

  @ApiProperty({
    type: String,
    example: 'Experience with IEP software is a plus.',
    nullable: true,
  })
  preferredQualifications: string | null;

  @ApiProperty({
    type: String,
    example: 'Monday to Friday, 8 AM to 3 PM.',
    nullable: true,
  })
  workSchedule: string | null;

  @ApiProperty({
    type: String,
    example: 'Health insurance, paid time off, and retirement plan.',
    nullable: true,
  })
  benefits: string | null;

  @ApiProperty({ type: Number, example: 2, nullable: true })
  noOfPositions: number | null;

  @ApiProperty({
    type: String,
    format: 'uri',
    example: 'https://example.com/apply',
    nullable: true,
  })
  applyFromUrl: string | null;

  @ApiProperty({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
    nullable: true,
  })
  locationType: JobLocationTypeEnum | null;

  @ApiProperty({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
    nullable: true,
  })
  contractType: JobContractTypeEnum | null;

  @ApiProperty({ type: Number, example: 40000, nullable: true })
  minPay: number | null;

  @ApiProperty({ type: Number, example: 60000, nullable: true })
  maxPay: number | null;

  @ApiProperty({
    enum: JobShowPayByEnum,
    example: JobShowPayByEnum.HOURLY,
    nullable: true,
  })
  showPayBy: JobShowPayByEnum | null;

  @ApiProperty({ type: Boolean, example: false, nullable: true })
  doNotDisclosePay: boolean | null;

  @ApiProperty({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
    nullable: true,
  })
  paymentCycle: JobPayCycleEnum | null;

  @ApiProperty({ type: Boolean, example: false, nullable: true })
  urgentlyNeeded: boolean | null;

  @ApiProperty({
    enum: JobStatusEnum,
    example: JobStatusEnum.PENDING,
    nullable: true,
  })
  status: JobStatusEnum | null;

  @ApiProperty({ type: Number, example: 40, nullable: true })
  expectedHours: number | null;

  @ApiProperty({
    type: String,
    format: 'date',
    example: '2026-08-01',
    nullable: true,
  })
  postedOn: Date | null;

  @ApiProperty({
    type: String,
    format: 'date',
    example: '2026-09-01',
    nullable: true,
  })
  expiresAt: Date | null;

  @ApiProperty({ example: false })
  featured: boolean;

  @ApiProperty({ type: JobCategoryResponseDto })
  category: JobCategoryResponseDto;

  @ApiProperty({ type: JobProfileResponseDto, nullable: true })
  profile: JobProfileResponseDto | null;

  @ApiProperty({ type: AddressResponseDto, nullable: true })
  address: AddressResponseDto | null;

  @ApiProperty({ type: SchoolResponseDto })
  school: SchoolResponseDto;

  @ApiProperty({ type: StaffResponseDto, nullable: true })
  staffManager: StaffResponseDto | null;

  @ApiProperty({ type: ContactResponseDto, nullable: true })
  manager: ContactResponseDto | null;
}

export class JobResponseOmitDto extends OmitType(JobResponseDto, [
  'manager',
  'staffManager',
]) {}
export class JobPublicDetailResponseDto extends JobResponseOmitDto {
  @ApiProperty({ type: [JobResponseOmitDto] })
  similarJobs: JobResponseOmitDto[];

  @ApiProperty({ example: 84 })
  applicantsCount: number;
}
