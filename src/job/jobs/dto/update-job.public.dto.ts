import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { StringField } from '@/shared/decorators';
import { CreatePublicJobDto } from './create-job.public.dto';

// Unlike posting, an existing job can also be paused or closed.
export class UpdatePublicJobDto extends PartialType(
  OmitType(CreatePublicJobDto, ['status'] as const),
) {
  @StringField({
    description: 'job status',
    enum: JobStatusEnum,
    example: JobStatusEnum.PAUSED,
    optional: true,
  })
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;
}
