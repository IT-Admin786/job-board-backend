import { StringField } from '@/shared/decorators';
import { BaseAddressRequestDto } from '@/shared/dto';

export class CreateDistrictAddressDto extends BaseAddressRequestDto {
  @StringField({
    description: 'district id',
    example: 'string',
  })
  districtId: string;
}
