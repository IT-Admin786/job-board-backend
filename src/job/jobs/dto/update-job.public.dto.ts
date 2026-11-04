import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { CreatePublicJobDto } from './create-job.public.dto';

// Unlike posting, an existing job can also be paused or closed.
export class UpdatePublicJobDto extends PartialType(
  OmitType(CreatePublicJobDto, ['status'] as const),
) {
  @ApiPropertyOptional({
    description: 'job status',
    enum: JobStatusEnum,
    example: JobStatusEnum.PAUSED,
  })
  @IsOptional()
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;
}
