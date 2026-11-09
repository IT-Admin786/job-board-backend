import { IsBoolean, IsEnum, IsInt, IsNumber } from 'class-validator';

import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import {
  BooleanField,
  DateField,
  IsSlug,
  NameField,
  NumberField,
  StringField,
  UrlField,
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

  @NumberField({
    description: 'number of open positions',
    example: 2,
    optional: true,
  })
  @IsInt()
  noOfPositions?: number;

  @UrlField({
    description: 'external apply url',
    example: 'https://example.com/apply',
    optional: true,
  })
  applyFromUrl?: string;

  @StringField({
    description: 'location type',
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
    optional: true,
  })
  @IsEnum(JobLocationTypeEnum)
  locationType?: JobLocationTypeEnum;

  @StringField({
    description: 'contract type',
    enum: JobContractTypeEnum,
    optional: true,
    example: JobContractTypeEnum.FULL_TIME,
  })
  @IsEnum(JobContractTypeEnum)
  contractType?: JobContractTypeEnum;

  @NumberField({
    description: 'minimum pay',
    example: 40000,
    optional: true,
  })
  minPay?: number;

  @NumberField({
    description: 'maximum pay',
    example: 60000,
    optional: true,
  })
  @IsNumber()
  maxPay?: number;

  @StringField({
    description: 'pay display cycle',
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.YEARLY,
    optional: true,
  })
  @IsEnum(JobShowPayByEnum)
  showPayBy?: JobShowPayByEnum;

  @StringField({
    description: 'pay disbursement cycle',
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.MONTHLY,
    optional: true,
  })
  @IsEnum(JobPayCycleEnum)
  paymentCycle?: JobPayCycleEnum;

  @BooleanField({
    description: 'whether the job is urgently needed',
    example: false,
    optional: true,
  })
  @IsBoolean()
  urgentlyNeeded?: boolean;

  @StringField({
    description: 'job status',
    enum: JobStatusEnum,
    example: JobStatusEnum.PENDING,
    optional: true,
  })
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;

  @BooleanField({
    description: 'whether the pay should be disclosed',
    example: false,
    optional: true,
  })
  doNotDisclosePay?: boolean;

  @NumberField({
    description: 'expected working hours',
    example: 40,
    optional: true,
  })
  @IsInt()
  expectedHours?: number;

  @DateField({
    description: 'posted on date',
    example: '2026-08-01',
    optional: true,
  })
  postedOn?: string;

  @DateField({
    description: 'expiry date',
    example: '2026-09-01',
    optional: true,
  })
  expiresAt?: string;
}
