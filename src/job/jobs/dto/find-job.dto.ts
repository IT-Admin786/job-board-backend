import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { JobPerformanceSortByEnum } from '@/job/jobs/types/job-performance';
import { JobSortByEnum } from '@/job/jobs/types/job-public';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import {
  BooleanQueryField,
  CoordinatesField,
  DateField,
  NumberField,
  StringArrayField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { CoordinatesDto } from '@/shared/dto/swagger';
import { BooleanStatusEnum } from '@/shared/types';

export class CommonFindJobPublicDto extends BaseFilterRequestDto {
  @StringField({
    description: 'job category id',
    optional: true,
  })
  jobCategoryId?: string;

  @CoordinatesField({
    description: 'coordinates in *latitude,longitude* format',
    example: '37.77,-122.42',
    optional: true,
    type: 'string',
  })
  coordinates?: CoordinatesDto;

  @NumberField({
    description: 'radial distance (in miles)',
    example: 25,
    optional: true,
    minimum: 0,
  })
  radialDistanceInMiles?: number;
}

export class FindJobPublicDto extends CommonFindJobPublicDto {
  @UuidField({
    description: 'school id, for the open jobs of one school',
    optional: true,
  })
  schoolId?: string;

  @BooleanQueryField({
    description: 'featured jobs',
    example: BooleanStatusEnum.ALL,
    optional: true,
  })
  featured?: BooleanStatusEnum;

  @StringArrayField({
    description: 'Contract Type of the job',
    optional: true,
    example: [JobContractTypeEnum.FULL_TIME],
  })
  @IsEnum(JobContractTypeEnum, { each: true })
  contractType?: JobContractTypeEnum[];

  @StringArrayField({
    description: 'Location Type of the job',
    optional: true,
    example: [JobLocationTypeEnum.REMOTE],
  })
  @IsEnum(JobLocationTypeEnum, { each: true })
  locationType?: JobLocationTypeEnum[];

  @NumberField({
    description: 'Minimum salary (in dollars)',
    optional: true,
    example: 30,
  })
  minSalary?: number;

  @StringField({
    description: 'pay by hourly or annually',
    optional: true,
    example: JobShowPayByEnum.HOURLY,
  })
  @IsEnum(JobShowPayByEnum)
  payBy?: JobShowPayByEnum;

  @StringField({
    description: 'sort by',
    optional: true,
    example: JobSortByEnum.MOST_RELEVANT,
  })
  @IsEnum(JobSortByEnum)
  sortBy?: JobSortByEnum;

  @NumberField({
    description: 'Maximum salary (in dollars)',
    optional: true,
    example: 50,
  })
  maxSalary?: number;

  @DateField({
    description: 'Date for filtering jobs',
    optional: true,
    example: '2026-01-01',
  })
  postedDateAfter?: string;
}

export class FindSimilarJobsDto {
  @NumberField({
    example: 3,
    description: 'Number of similar jobs to return',
    optional: true,
    minimum: 1,
    maximum: 20,
  })
  limit?: number;
}

export class FindJobDto extends CommonFindJobPublicDto {
  @UuidField({
    description: 'school id',
    optional: true,
  })
  schoolId?: string;

  @UuidField({
    description: 'job profile id',
    optional: true,
  })
  jobProfileId?: string;

  @ApiPropertyOptional({
    description: 'job status',
    enum: JobStatusEnum,
  })
  @IsOptional()
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;
}

// No schoolId on purpose: the employer's school always comes from the
// authenticated contact, never from the request.
export class FindJobPerformanceDto extends BaseFilterRequestDto {
  @StringField({
    description: 'job status',
    optional: true,
    example: JobStatusEnum.OPEN,
    enum: JobStatusEnum,
  })
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;

  @StringField({
    description: 'sort order; defaults to most recent',
    optional: true,
    example: JobPerformanceSortByEnum.MOST_RECENT,
    enum: JobPerformanceSortByEnum,
    default: JobPerformanceSortByEnum.MOST_RECENT,
  })
  @IsEnum(JobPerformanceSortByEnum)
  sortBy?: JobPerformanceSortByEnum;
}
