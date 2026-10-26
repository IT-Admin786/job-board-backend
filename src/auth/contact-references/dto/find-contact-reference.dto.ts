import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindContactReferenceDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'only references of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
