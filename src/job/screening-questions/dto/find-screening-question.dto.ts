import { OmitType } from '@nestjs/swagger';

import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindScreeningQuestionDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by screening question category id',
    optional: true,
  })
  screeningQuestionCategoryId?: string;

  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active screening questions, so there is no status filter.
export class FindScreeningQuestionPublicDto extends OmitType(
  FindScreeningQuestionDto,
  ['status'] as const,
) {}
