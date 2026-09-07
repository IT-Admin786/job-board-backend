import { NameField, StringField } from '@/shared/decorators';
import { CoordinatesDto } from './swagger';

export class BaseAddressRequestWithoutLabelDto extends CoordinatesDto {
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

  @StringField({
    description: 'country',
    example: 'India',
  })
  country: string;

  @StringField({
    description: 'country code',
    example: 'IND',
  })
  countryCode: string;

  @StringField({
    description: 'state',
    example: 'Maharashtra',
  })
  state: string;

  @StringField({
    description: 'state code',
    example: 'MH',
  })
  stateCode: string;

  @StringField({
    description: 'city',
    example: 'Navi Mumbai',
  })
  city: string;

  @StringField({
    description: 'zipcode',
    example: '401504',
  })
  zipCode: string;
}

export class BaseAddressRequestDto extends BaseAddressRequestWithoutLabelDto {
  @NameField({
    description: 'address label',
    example: 'Permanent address',
  })
  label: string;
}
