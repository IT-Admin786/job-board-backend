import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsUrl,
} from 'class-validator';

import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import {
  BooleanField,
  IsSlug,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateJobDto {
  @UuidField({
    description: 'manager id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  managerId?: string;

  @UuidField({
    description: 'staff manager id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  staffManagerId: string;

  @UuidField({
    description: 'school id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  schoolId: string;

  @UuidField({
    description: 'address id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  addressId: string;

  @UuidField({
    description: 'job category id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
  })
  jobCategoryId: string;

  @UuidField({
    description: 'job profile id the job belongs to',
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  jobProfileId?: string;

  @NameField({
    description: 'job title',
    example: 'Special Education Teacher',
  })
  title: string;

  @NameField({
    description: 'job slug',
    example: 'special-education-teacher',
  })
  @IsSlug()
  slug: string;

  @StringField({
    description: 'job description',
    example: 'We are looking for a passionate special education teacher.',
    optional: true,
  })
  description?: string;

  @StringField({
    description: 'job responsibilities',
    example: 'We are looking for a passionate special education teacher.',
    optional: true,
  })
  responsibilities?: string;

  @StringField({
    description: 'job requirements',
    example: 'Bachelors degree in Education',
    optional: true,
  })
  requirements?: string;

  @StringField({
    description: 'job qualification',
    example: 'Bachelors degree in Education',
    optional: true,
  })
  preferredQualifications?: string;

  @StringField({
    description: 'benefits',
    example: 'Travel reimbursement',
    optional: true,
  })
  benefits?: string;

  @StringField({
    description: 'work schedule',
    example: '9:00 am to 5:00 pm',
    optional: true,
  })
  workSchedule?: string;

  @ApiPropertyOptional({
    description: 'number of open positions',
    example: 2,
  })
  @IsOptional()
  @IsInt()
  noOfPositions?: number;

  @ApiPropertyOptional({
    description: 'external apply url',
    example: 'https://example.com/apply',
  })
  @IsOptional()
  @IsUrl()
  applyFromUrl?: string;

  @ApiPropertyOptional({
    description: 'location type',
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
  })
  @IsOptional()
  @IsEnum(JobLocationTypeEnum)
  locationType?: JobLocationTypeEnum;

  @ApiPropertyOptional({
    description: 'contract type',
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  @IsOptional()
  @IsEnum(JobContractTypeEnum)
  contractType?: JobContractTypeEnum;

  @ApiPropertyOptional({
    description: 'minimum pay',
    example: 40000,
  })
  @IsOptional()
  @IsNumber()
  minPay?: number;

  @ApiPropertyOptional({
    description: 'maximum pay',
    example: 60000,
  })
  @IsOptional()
  @IsNumber()
  maxPay?: number;

  @ApiPropertyOptional({
    description: 'pay display cycle',
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.YEARLY,
  })
  @IsOptional()
  @IsEnum(JobShowPayByEnum)
  showPayBy?: JobShowPayByEnum;

  @ApiPropertyOptional({
    description: 'pay disbursement cycle',
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.MONTHLY,
  })
  @IsOptional()
  @IsEnum(JobPayCycleEnum)
  paymentCycle?: JobPayCycleEnum;

  @ApiPropertyOptional({
    description: 'whether the job is urgently needed',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  urgentlyNeeded?: boolean;

  @ApiPropertyOptional({
    description: 'job status',
    enum: JobStatusEnum,
    example: JobStatusEnum.PENDING,
  })
  @IsOptional()
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;

  @BooleanField({
    description: 'whether the pay should be disclosed',
    example: false,
    optional: true,
  })
  doNotDisclosePay?: boolean;

  @ApiPropertyOptional({
    description: 'expected working hours',
    example: 40,
  })
  @IsOptional()
  @IsInt()
  expectedHours?: number;

  @ApiPropertyOptional({
    description: 'posted on date',
    example: '2026-08-01',
  })
  @IsOptional()
  @IsDateString()
  postedOn?: string;

  @ApiPropertyOptional({
    description: 'expiry date',
    example: '2026-09-01',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
