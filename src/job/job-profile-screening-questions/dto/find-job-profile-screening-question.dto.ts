import { OmitType } from '@nestjs/swagger';

import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobProfileScreeningQuestionDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job profile id',
    optional: true,
  })
  jobProfileId?: string;

  @UuidField({
    description: 'Filter by screening question id',
    optional: true,
  })
  screeningQuestionId?: string;

  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active screening questions, so there is no status filter.
export class FindJobProfileScreeningQuestionPublicDto extends OmitType(
  FindJobProfileScreeningQuestionDto,
  ['status'] as const,
) {}
