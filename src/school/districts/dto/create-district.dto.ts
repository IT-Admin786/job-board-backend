import { StringField } from '@/shared/decorators';

export class CreateDistrictDto {
  @StringField({
    description: 'district name',
    example: 'Meridian District',
  })
  name: string;

  @StringField({
    description: 'address id',
  })
  addressId: string;
}
