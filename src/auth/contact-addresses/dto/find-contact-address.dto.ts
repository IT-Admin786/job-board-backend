import { UuidField } from '@/shared/decorators';
import { BaseAddressFilterRequestDto } from '@/shared/dto';

export class FindContactAddressDto extends BaseAddressFilterRequestDto {
  @UuidField({
    description: 'only addresses of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
