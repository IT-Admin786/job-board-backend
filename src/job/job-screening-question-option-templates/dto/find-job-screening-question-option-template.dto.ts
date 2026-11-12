import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionOptionTemplateDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job screening question template id',
    optional: true,
  })
  jobScreeningQuestionTemplateId?: string;
}
