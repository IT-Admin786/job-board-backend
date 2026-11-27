import { StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindScreeningQuestionCategoryDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

export class FindScreeningQuestionCategoryPublicDto extends BaseFilterRequestDto {}
