import { StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobScreeningQuestionTypeDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

export class FindJobScreeningQuestionTypePublicDto extends BaseFilterRequestDto {}
