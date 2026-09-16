import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import {
  BooleanQueryField,
  CoordinatesField,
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

  @ApiPropertyOptional({
    description: 'radial distance (in miles)',
    example: 25,
  })
  @IsOptional()
  @IsNumber()
  radialDistanceInMiles?: number;
}

export class FindJobPublicDto extends CommonFindJobPublicDto {
  @BooleanQueryField({
    description: 'featured jobs',
    example: BooleanStatusEnum.ALL,
    optional: true,
  })
  featured?: BooleanStatusEnum;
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
