import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindContactLanguageDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'only languages of this contact are returned',
    optional: true,
  })
  contactId?: string;
}
