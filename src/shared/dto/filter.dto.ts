import { NumberField, StringField } from '@/shared/decorators';
import { BasePaginationRequestDto } from './pagination.dto';

// It will contain the common parameter used for filtering like show delete and all.
export class BaseFilterRequestDto extends BasePaginationRequestDto {}

export class BaseAddressFilterRequestDto extends BaseFilterRequestDto {
  @NumberField({
    description: 'country id',
    example: 1,
    optional: true,
  })
  countryId?: number;

  @NumberField({
    description: 'state id',
    example: 1,
    optional: true,
  })
  stateId?: number;

  @NumberField({
    description: 'city id',
    example: 1,
    optional: true,
  })
  cityId?: number;

  @StringField({
    description: 'zipcode',
    example: '401504',
    optional: true,
  })
  zipCode?: string;
}
