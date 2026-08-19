import { StringField } from '@/shared/decorators';
import { BaseAddressFilterRequestDto } from '@/shared/dto';

export class FindDistrictAddressDto extends BaseAddressFilterRequestDto {
  @StringField({
    example: '3aab2374-4518-4707-a401-45d5630ff0b3',
    description: 'district id',
    optional: true,
  })
  districtId?: string;
}
