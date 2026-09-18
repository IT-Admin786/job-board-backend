import { IsLatitude, IsLongitude } from 'class-validator';

import { StringField } from '@/shared/decorators';

export class LocationReverseDto {
  @StringField({
    example: '51.508',
  })
  @IsLatitude()
  latitude: string;

  @StringField({
    example: '51.508',
  })
  @IsLongitude()
  longitude: string;
}
