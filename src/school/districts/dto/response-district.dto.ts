import { StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class DistrictResponseDto extends BaseResponseDto {
  @StringField({
    description: 'district id',
  })
  districtId: string;

  @StringField({
    description: 'address id',
  })
  addressId: string;

  @StringField({
    description: 'district name',
    example: 'Meridian district',
  })
  name: string;
}
