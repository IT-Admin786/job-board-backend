import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { CoordinatesField, StringField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { CoordinatesDto } from '@/shared/dto/swagger';

export class FindJobDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'school id',
  })
  schoolId?: string;

  @ApiPropertyOptional({
    description: 'job status',
    enum: JobStatusEnum,
  })
  @IsOptional()
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;
}

export class FindJobPublicDto extends BaseFilterRequestDto {
  @StringField({
    description: 'category field',
    optional: true,
  })
  category?: string;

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
