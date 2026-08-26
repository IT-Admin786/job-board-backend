import {
  CoordinatesField,
  NameField,
  NumberField,
  StringField,
} from '@/shared/decorators';
import { CoordinateType } from '@/shared/types';

export class BaseAddressRequestWithoutLabelDto {
  @StringField({
    description: 'address line 1',
    example: 'Navi Mumbai',
  })
  addressLine1: string;

  @StringField({
    description: 'address line 2',
    example: 'Sector 20',
    optional: true,
  })
  addressLine2: string | null;

  @NumberField({
    description: 'country id',
    example: 1,
  })
  countryId: number;

  @NumberField({
    description: 'state id',
    example: 1,
  })
  stateId: number;

  @NumberField({
    description: 'city id',
    example: 1,
  })
  cityId: number;

  @StringField({
    description: 'zipcode',
    example: '401504',
  })
  zipCode: string;

  @CoordinatesField({
    description: 'coordinates',
    example: [10, 10],
    optional: true,
  })
  coordinates: CoordinateType | null;
}

export class BaseAddressRequestDto extends BaseAddressRequestWithoutLabelDto {
  @NameField({
    description: 'address label',
    example: 'Permanent address',
  })
  label: string;
}
