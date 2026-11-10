import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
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
  DateField,
  NameField,
  NumberField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';

// Employers can only save a draft (pending) or publish (open) a new job.
const EMPLOYER_CREATE_JOB_STATUSES = [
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
  })
  jobProfileId: string;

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

  @BooleanField({
    description:
      "places the job at the school's address; can't be sent with an address",
    example: true,
    optional: true,
  })
  useSchoolAddress?: boolean;

  @UuidField({
    description:
      "school to post the job at, for an employer without a school; the job uses the school's address. Must match the employer's school when they have one",
    example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6',
    optional: true,
  })
  schoolId?: string;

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

  @NumberField({
    description: 'number of openings',
    example: 2,
    minimum: 1,
    optional: true,
  })
  @Min(1)
  noOfPositions?: number;

  @UrlField({
    description: 'external application url (careers page / ATS)',
    example: 'https://example.com/apply',
    optional: true,
  })
  applyFromUrl?: string;

  @StringField({
    description: 'work model',
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.HYBRID,
    optional: true,
  })
  @IsEnum(JobLocationTypeEnum)
  locationType?: JobLocationTypeEnum;

  @StringField({
    description: 'employment type',
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
    optional: true,
  })
  @IsEnum(JobContractTypeEnum)
  contractType?: JobContractTypeEnum;

  @NumberField({
    description: 'minimum pay',
    example: 40000,
    minimum: 0,
    optional: true,
  })
  @Min(0)
  minPay?: number;

  @NumberField({
    description: 'maximum pay',
    example: 60000,
    minimum: 0,
    optional: true,
  })
  @Min(0)
  maxPay?: number;

  @StringField({
    description: 'pay type, salary (annually) or hourly',
    enum: JobShowPayByEnum,
    example: JobShowPayByEnum.ANNUALLY,
    optional: true,
  })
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

  @NumberField({
    description: 'expected working hours per week',
    example: 40,
    minimum: 0,
    optional: true,
  })
  @IsInt()
  @Min(0)
  expectedHours?: number;

  @DateField({
    description: 'application deadline',
    example: '2026-12-31',
    optional: true,
  })
  expiresAt?: string;

  @StringField({
    description: 'pending saves a draft, open publishes the job',
    enum: EMPLOYER_CREATE_JOB_STATUSES,
    example: JobStatusEnum.OPEN,
    default: JobStatusEnum.PENDING,
  })
  @IsOptional()
  @IsIn(EMPLOYER_CREATE_JOB_STATUSES)
  status?: (typeof EMPLOYER_CREATE_JOB_STATUSES)[number];
}
