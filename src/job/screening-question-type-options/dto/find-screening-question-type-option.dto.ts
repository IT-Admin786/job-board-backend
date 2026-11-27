import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindScreeningQuestionTypeOptionPublicDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by screening question id',
    optional: true,
  })
  screeningQuestionId?: string;
}

export class FindScreeningQuestionTypeOptionDto extends FindScreeningQuestionTypeOptionPublicDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}
