import { StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobScreeningQuestionOptionDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

export class FindJobScreeningQuestionOptionPublicDto extends BaseFilterRequestDto {}
