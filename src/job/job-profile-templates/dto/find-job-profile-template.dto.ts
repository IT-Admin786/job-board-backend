import { OmitType } from '@nestjs/swagger';

import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobProfileTemplateDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job profile id',
    optional: true,
  })
  jobProfileId?: string;

  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active templates, so there is no status filter.
export class FindJobProfileTemplatePublicDto extends OmitType(
  FindJobProfileTemplateDto,
  ['status'] as const,
) {}
