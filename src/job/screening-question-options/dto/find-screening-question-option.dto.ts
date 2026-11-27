import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindScreeningQuestionOptionDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by screening question id',
    optional: true,
  })
  screeningQuestionId?: string;
}
