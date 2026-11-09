import { StatusField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobProfileDto extends BaseFilterRequestDto {
  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active job profiles, so there is no status filter.
export class FindJobProfilePublicDto extends BaseFilterRequestDto {}
