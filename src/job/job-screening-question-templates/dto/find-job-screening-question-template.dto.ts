import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningQuestionTemplateDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job screening question type id',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;
}
