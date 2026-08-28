import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { JobStatusEnum } from '@/job/types';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobDto extends BaseFilterRequestDto {
  @ApiPropertyOptional({
    description: 'school id',
  })
  @IsOptional()
  @IsUUID()
  schoolId?: string;

  @ApiPropertyOptional({
    description: 'job status',
    enum: JobStatusEnum,
  })
  @IsOptional()
  @IsEnum(JobStatusEnum)
  status?: JobStatusEnum;
}
