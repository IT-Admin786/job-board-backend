import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobScreeningQuestionTypeOptionPublicDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job screening question type id',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;

  @UuidField({
    description: 'Filter by job screening question option id',
    optional: true,
  })
  jobScreeningQuestionOptionId?: string;
}

export class FindJobScreeningQuestionTypeOptionDto extends FindJobScreeningQuestionTypeOptionPublicDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}
