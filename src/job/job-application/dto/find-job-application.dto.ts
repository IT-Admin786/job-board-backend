import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { JobApplicationStatusEnum } from '@/job/types';
import { UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';

export class FindJobApplicationDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'job id',
    optional: true,
  })
  jobId?: string;

  @UuidField({
    description: 'contact id of the applicant',
    optional: true,
  })
  contactId?: string;

  @ApiPropertyOptional({
    description: 'job application status',
    enum: JobApplicationStatusEnum,
  })
  @IsOptional()
  @IsEnum(JobApplicationStatusEnum)
  status?: JobApplicationStatusEnum;
}
