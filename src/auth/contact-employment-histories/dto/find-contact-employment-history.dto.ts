import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindContactEmploymentHistoryDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'only employment histories of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
