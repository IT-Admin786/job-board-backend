import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobProfileScreeningQuestionIdealAnswerDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job profile screening question id',
    optional: true,
  })
  jobProfileScreeningQuestionId?: string;
}
