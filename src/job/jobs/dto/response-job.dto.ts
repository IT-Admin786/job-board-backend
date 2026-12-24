import { ApiProperty, OmitType, PickType } from '@nestjs/swagger';
import { IsArray, IsEnum } from 'class-validator';

import { ContactResponseDto } from '@/auth/contacts/dto';
import { StaffResponseDto } from '@/auth/staffs/dto';
import { JobApplicationResponseDto } from '@/job/job-application/dto/response-job-application.dto';
import { JobCategoryResponseDto } from '@/job/job-categories/dto';
import { JobProfileResponseDto } from '@/job/job-profiles/dto';
import { JobScreeningQuestionSingleResponseDto } from '@/job/job-screening-questions/dto';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressResponseDto } from '@/school/addresses/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import {
  BooleanField,
  DateField,
  NumberField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @UuidField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  managerId: string | null;

  @UuidField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  staffManagerId: string | null;

  @UuidField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  schoolId: string | null;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @UuidField({
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    nullable: true,
  })
  addressId: string | null;

  @StringField({ example: 'Special Education Teacher' })
  title: string;

  @StringField({ example: 'special-education-teacher' })
  slug: string;

  @StringField({
    example: 'We are looking for a passionate special education teacher.',
    nullable: true,
  })
  description: string | null;

  @NumberField({ example: 2, nullable: true })
  noOfPositions: number | null;

  @UrlField({
    example: 'https://example.com/apply',
    nullable: true,
  })
  applyFromUrl: string | null;

  @StringField({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
    nullable: true,
  })
  @IsEnum(JobLocationTypeEnum)
  locationType: JobLocationTypeEnum | null;

  @StringField({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
    nullable: true,
  })
  @IsEnum(JobContractTypeEnum)
  contractType: JobContractTypeEnum | null;

  @NumberField({ example: 40000, nullable: true })
  minPay: number | null;

  @NumberField({ example: 60000, nullable: true })
  maxPay: number | null;

  @StringField({
    enum: JobShowPayByEnum,
    example: JobShowPayByEnum.HOURLY,
    nullable: true,
  })
  @IsEnum(JobShowPayByEnum)
  showPayBy: JobShowPayByEnum | null;

  @BooleanField({ example: false, nullable: true })
  doNotDisclosePay: boolean | null;

  @StringField({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
    nullable: true,
  })
  @IsEnum(JobPayCycleEnum)
  paymentCycle: JobPayCycleEnum | null;

  @BooleanField({ example: false, nullable: true })
  urgentlyNeeded: boolean | null;

  @StringField({
    enum: JobStatusEnum,
    example: JobStatusEnum.PENDING,
    nullable: true,
  })
  @IsEnum(JobStatusEnum)
  status: JobStatusEnum | null;

  @NumberField({ example: 40, nullable: true })
  expectedHours: number | null;

  @StringField({
    format: 'date',
    example: '2026-08-01',
    nullable: true,
  })
  postedOn: Date | null;

  @DateField({
    format: 'date',
    example: '2026-09-01',
    nullable: true,
  })
  expiresAt: Date | null;

  @BooleanField({ example: false })
  featured: boolean;

  @ApiProperty({ type: JobCategoryResponseDto })
  category: JobCategoryResponseDto;

  @ApiProperty({ type: JobProfileResponseDto, nullable: true })
  profile: JobProfileResponseDto | null;
}

export class JobSingleResponseDto extends JobResponseDto {
  @ApiProperty({ type: AddressResponseDto, nullable: true })
  address: AddressResponseDto | null;

  @StringField({ enum: JobLocationTypeEnum, nullable: true })
  @IsEnum(JobLocationTypeEnum)
  school: SchoolResponseDto | null;

  @ApiProperty({ type: StaffResponseDto, nullable: true })
  staffManager: StaffResponseDto | null;

  @ApiProperty({ type: ContactResponseDto, nullable: true })
  manager: ContactResponseDto | null;

  @ApiProperty({ type: [JobScreeningQuestionSingleResponseDto] })
  @IsArray()
  screeningQuestions: JobScreeningQuestionSingleResponseDto[];
}

// Job as the employer sees it, without the admin-only manager fields.
export class JobEmployerDto extends OmitType(JobResponseDto, [
  'managerId',
  'staffManagerId',
] as const) {
  @ApiProperty({ type: AddressResponseDto, nullable: true })
  address: AddressResponseDto | null;

  @ApiProperty({ type: SchoolResponseDto, nullable: true })
  school: SchoolResponseDto | null;
}

export class JobEmployerResponseDto {
  @ApiProperty({
    type: JobEmployerDto,
  })
  job: JobEmployerDto;

  @ApiProperty({
    type: () => [JobApplicationResponseDto],
  })
  recentApplications: JobApplicationResponseDto[];
}

// The contact fields shown publicly on a job. profileUrl is the contact's
// current profile image: an employer changing it in their profile changes it
// on their published jobs too.
export class JobPublicManagerResponseDto extends PickType(ContactResponseDto, [
  'contactId',
  'firstName',
  'lastName',
  'profileUrl',
] as const) {}

export class JobPublicDetailResponseDto extends JobResponseDto {
  @ApiProperty({ type: JobPublicManagerResponseDto, nullable: true })
  manager: JobPublicManagerResponseDto | null;

  @ApiProperty({ type: [JobResponseDto] })
  similarJobs: JobResponseDto[];

  @ApiProperty({ example: 84 })
  applicantsCount: number;

  @BooleanField({
    example: false,
    description:
      'Whether the logged-in candidate has applied to the job. False for guests and draft applications.',
  })
  isApplied: boolean;
}
