import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobScreeningIdealAnswerDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job screening question id',
    optional: true,
  })
  jobScreeningQuestionId?: string;
}
