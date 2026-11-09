import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { JobProfileTemplateTypeEnum } from '@/job/types';
import { StatusField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { ActiveStatusEnum } from '@/shared/types';

export class FindJobProfileTemplateDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'Filter by job profile id',
    optional: true,
  })
  jobProfileId?: string;

  @ApiPropertyOptional({
    description: 'Filter by job profile template type',
    enum: JobProfileTemplateTypeEnum,
  })
  @IsOptional()
  @IsEnum(JobProfileTemplateTypeEnum)
  type?: JobProfileTemplateTypeEnum;

  @StatusField({ optional: true })
  status?: ActiveStatusEnum;
}

// Employers only see active templates, so there is no status filter.
export class FindJobProfileTemplatePublicDto extends OmitType(
  FindJobProfileTemplateDto,
  ['status'] as const,
) {}
