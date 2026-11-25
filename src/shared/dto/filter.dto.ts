import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min } from 'class-validator';

import { CoordinatesField, StringField } from '@/shared/decorators';
import { BasePaginationRequestDto } from './pagination.dto';
import { CoordinatesDto } from './swagger';

// It will contain the common parameter used for filtering like show delete and all.
export class BaseFilterRequestDto extends BasePaginationRequestDto {}

export class BaseAddressFilterRequestDto extends BaseFilterRequestDto {
  @StringField({
    description: 'country',
    optional: true,
  })
  country?: string;

  @StringField({
    description: 'state',
    optional: true,
  })
  state?: string;

  @StringField({
    description: 'city',
    optional: true,
  })
  city?: string;

  @StringField({
    description: 'zipcode',
    optional: true,
  })
  zipCode?: string;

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
  @Min(0)
  radialDistanceInMiles?: number;
}
