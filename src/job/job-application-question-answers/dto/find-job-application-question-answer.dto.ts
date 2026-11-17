import { BooleanField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobApplicationQuestionAnswerDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job application id',
    optional: true,
  })
  jobApplicationId?: string;

  @UuidField({
    description: 'Filter by job screening question id',
    optional: true,
  })
  jobScreeningQuestionId?: string;

  @BooleanField({
    description: 'Filter by whether the answer matches the ideal answer',
    optional: true,
  })
  isIdeal?: boolean;
}
