import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { CreateAddressDto } from '@/school/addresses/dto';
import {
  BooleanField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

// Employers can only save a draft (pending) or publish (open) a new job.
export const EMPLOYER_CREATE_JOB_STATUSES = [
  JobStatusEnum.PENDING,
  JobStatusEnum.OPEN,
] as const;

// Body of the employer's post-job wizard. The school and manager come from the
// logged in employer, and the slug is generated from the title.
export class CreatePublicJobDto {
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

  @ApiPropertyOptional({
    description:
      "job location. Defaults to the school's address when not provided, required when the employer has no school",
    type: CreateAddressDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateAddressDto)
  address?: CreateAddressDto;

  @StringField({
    description: 'job summary',
    example: 'We are looking for a passionate special education teacher.',
    optional: true,
  })
  description?: string;

  @StringField({
    description: 'job responsibilities',
    example: 'Assist students with individualized education plans.',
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
    description: 'preferred qualifications',
    example: 'Experience with IEP software is a plus.',
    optional: true,
  })
  preferredQualifications?: string;

  @StringField({
    description: 'benefits',
    example: 'Health insurance, paid time off',
    optional: true,
  })
  benefits?: string;

  @StringField({
    description: 'work schedule',
    example: 'Monday to Friday, 9:00 am to 5:00 pm',
    optional: true,
  })
  workSchedule?: string;

  @ApiPropertyOptional({
    description: 'number of openings',
    example: 2,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  noOfPositions?: number;

  @ApiPropertyOptional({
    description: 'external application url (careers page / ATS)',
    example: 'https://example.com/apply',
  })
  @IsOptional()
  @IsUrl()
  applyFromUrl?: string;

  @ApiPropertyOptional({
    description: 'work model',
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.HYBRID,
  })
  @IsOptional()
  @IsEnum(JobLocationTypeEnum)
  locationType?: JobLocationTypeEnum;

  @ApiPropertyOptional({
    description: 'employment type',
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  @IsOptional()
  @IsEnum(JobContractTypeEnum)
  contractType?: JobContractTypeEnum;

  @ApiPropertyOptional({
    description: 'minimum pay',
    example: 40000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minPay?: number;

  @ApiPropertyOptional({
    description: 'maximum pay',
    example: 60000,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxPay?: number;

  @ApiPropertyOptional({
    description: 'pay type, salary (annually) or hourly',
    enum: JobShowPayByEnum,
    example: JobShowPayByEnum.ANNUALLY,
  })
  @IsOptional()
  @IsEnum(JobShowPayByEnum)
  showPayBy?: JobShowPayByEnum;

  @ApiPropertyOptional({
    description: 'pay period',
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.YEARLY,
  })
  @IsOptional()
  @IsEnum(JobPayCycleEnum)
  paymentCycle?: JobPayCycleEnum;

  @BooleanField({
    description: 'whether the pay should be hidden from candidates',
    example: false,
    optional: true,
  })
  doNotDisclosePay?: boolean;

  @ApiPropertyOptional({
    description: 'whether the job is urgently needed',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  urgentlyNeeded?: boolean;

  @ApiPropertyOptional({
    description: 'expected working hours per week',
    example: 40,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  expectedHours?: number;

  @ApiPropertyOptional({
    description: 'application deadline',
    example: '2026-12-31',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({
    description: 'pending saves a draft, open publishes the job',
    enum: EMPLOYER_CREATE_JOB_STATUSES,
    example: JobStatusEnum.OPEN,
    default: JobStatusEnum.PENDING,
  })
  @IsOptional()
  @IsIn(EMPLOYER_CREATE_JOB_STATUSES)
  status?: (typeof EMPLOYER_CREATE_JOB_STATUSES)[number];
}
