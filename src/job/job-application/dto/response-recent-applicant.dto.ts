import { ApiProperty } from '@nestjs/swagger';

import { JobResponseDto } from '@/job/jobs/dto';
import { JobApplicationResponseDto } from './response-job-application.dto';

export class RecentApplicantResponseDto extends JobApplicationResponseDto {
  @ApiProperty({ type: JobResponseDto })
  job: JobResponseDto;
}
