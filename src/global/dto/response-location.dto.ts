import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsLatitude, IsLongitude } from 'class-validator';

import { StringField, UrlField } from '@/shared/decorators';

class LocationResponseAddressDto {
  @StringField({
    example: 'New York',
    optional: true,
  })
  name?: string;

  @StringField({
    example: 'New York',
    optional: true,
  })
  city?: string;

  @StringField({
    example: 'New York',
    optional: true,
  })
  state?: string;

  @StringField({
    example: 'NY',
    optional: true,
  })
  stateCode?: string;

  @StringField({
    example: '10007',
    optional: true,
  })
  zipCode?: string;

  @StringField({
    example: 'United States of America',
    optional: true,
  })
  country?: string;

  @StringField({
    example: 'Los Angeles County',
  })
  county?: string;

  @StringField({
    example: 'U.S. Route 66',
  })
  road?: string;

  @StringField({
    example: 'California',
  })
  suburb?: string;

  @StringField({
    example: 'us',
    optional: true,
  })
  countryCode?: string;

  @StringField({
    example: 'Levittown',
    optional: true,
  })
  neighbourhood?: string;
}

export class LocationResponseDto {
  @StringField({
    example: '342683924893',
    optional: true,
  })
  placeId?: string;

  @StringField({
    example: '342683924893',
    optional: true,
  })
  osmId?: string;

  @StringField({
    example: 'way',
    optional: true,
  })
  osmType?: string;

  @StringField({
    example: 'tourism',
    optional: true,
  })
  class?: string;

  @UrlField({
    example: 'https://locationiq.com/attribution',
    optional: true,
  })
  licence?: string;

  @ApiPropertyOptional({
    type: [String],
  })
  boundingBox?: string[];

  @StringField({
    example: 'attraction',
    optional: true,
  })
  type?: string;

  @StringField({
    example: '51.508',
    optional: true,
  })
  @IsLatitude()
  latitude?: string;

  @StringField({
    example: '51.508',
    optional: true,
  })
  @IsLongitude()
  longitude?: string;

  @StringField({
    example: 'New York',
    optional: true,
  })
  displayName?: string;

  @StringField({
    example: 'New York',
    optional: true,
  })
  displayPlace?: string;

  @StringField({
    example: 'New York',
    optional: true,
  })
  displayAddress?: string;

  @ApiPropertyOptional({
    type: LocationResponseAddressDto,
  })
  address?: LocationResponseAddressDto;
}
