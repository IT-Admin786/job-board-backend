import { StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobBenefitTemplateDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active templates, so there is no status filter.
export class FindJobBenefitTemplatePublicDto extends BaseFilterRequestDto {}
