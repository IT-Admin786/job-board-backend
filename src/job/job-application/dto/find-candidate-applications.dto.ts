import { IsEnum, NotEquals } from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';
import { StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindCandidateApplicationsDto extends BaseFilterRequestDto {
  @StringField({
    description: 'application status; draft is not accepted',
    optional: true,
    example: JobApplicationStatusEnum.APPLIED,
    enum: JobApplicationStatusEnum,
  })
  @IsEnum(JobApplicationStatusEnum)
  @NotEquals(JobApplicationStatusEnum.DRAFT)
  status?: JobApplicationStatusEnum;
}
