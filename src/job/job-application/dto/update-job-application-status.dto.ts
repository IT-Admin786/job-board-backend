import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  Length,
  NotEquals,
} from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';

export class UpdateJobApplicationStatusDto {
  @ApiProperty({
    description: 'job application status; draft is not accepted',
    enum: JobApplicationStatusEnum,
    example: JobApplicationStatusEnum.SHORTLISTED,
  })
  @IsEnum(JobApplicationStatusEnum)
  @NotEquals(JobApplicationStatusEnum.DRAFT, {
    message: 'status must be one of: applied, shortlisted, hired, rejected',
  })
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
