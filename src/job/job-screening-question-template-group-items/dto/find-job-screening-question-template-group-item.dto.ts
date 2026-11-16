import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionTemplateGroupItemDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by screening question template group id',
    optional: true,
  })
  jobScreeningQuestionTemplateGroupId?: string;

  @UuidField({
    description: 'Filter by screening question template id',
    optional: true,
  })
  jobScreeningQuestionTemplateId?: string;
}
