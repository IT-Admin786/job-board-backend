import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';

export class UpdateJobApplicationStatusDto {
  @ApiProperty({
    description: 'job application status',
    enum: JobApplicationStatusEnum,
    example: JobApplicationStatusEnum.SHORTLISTED,
  })
  @IsEnum(JobApplicationStatusEnum)
  status: JobApplicationStatusEnum;

  @ApiPropertyOptional({
    description: 'remark for the status update',
    example: 'Strong candidate, moving to next round',
  })
  @IsOptional()
  @IsString()
  @Length(1, 255)
  remark?: string;
}
