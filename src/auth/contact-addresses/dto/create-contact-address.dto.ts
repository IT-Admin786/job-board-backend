import { UuidField } from '@/shared/decorators';
import { BaseAddressRequestDto } from '@/shared/dto';

export class CreateContactAddressDto extends BaseAddressRequestDto {
  @UuidField({ description: 'contact the address belongs to' })
  contactId: string;
}
