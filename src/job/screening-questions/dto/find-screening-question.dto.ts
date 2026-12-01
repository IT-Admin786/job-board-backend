import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindScreeningQuestionDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;

  @UuidField({ optional: true })
  categoryId?: string;
}

export class FindScreeningQuestionPublicDto extends BaseFilterRequestDto {
  @UuidField({ optional: true })
  categoryId?: string;
}
