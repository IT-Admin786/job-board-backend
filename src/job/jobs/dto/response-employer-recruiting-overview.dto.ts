import { ApiProperty, PickType } from '@nestjs/swagger';

import { NumberField, StringField } from '@/shared/decorators';
import { JobResponseDto } from './response-job.dto';

export class EmployerActiveJobResponseDto extends PickType(JobResponseDto, [
  'jobId',
  'title',
  'slug',
  'contractType',
  'locationType',
] as const) {
  @StringField({ format: 'date', example: '2026-08-01', nullable: true })
  postedOn: string | null;

  @StringField({ example: 'New York', nullable: true })
  city: string | null;

  @StringField({ example: 'New York', nullable: true })
  state: string | null;

  @StringField({ example: 'NY', nullable: true })
  stateCode: string | null;

  @StringField({ example: '34', description: 'applicant count, as a string' })
  totalApplicants: string;
}

export class EmployerRecruitingStatsResponseDto {
  @NumberField({ example: 4 })
  activeJobs: number;

  @NumberField({ example: 124 })
  totalApplicants: number;

  @NumberField({ example: 8, description: 'hired applicants' })
  positionsFilled: number;
}

export class EmployerRecruitingOverviewResponseDto {
  @ApiProperty({
    type: [EmployerActiveJobResponseDto],
    description: 'the 5 most recently posted active jobs',
  })
  recentActiveJobs: EmployerActiveJobResponseDto[];

  @ApiProperty({ type: EmployerRecruitingStatsResponseDto })
  stats: EmployerRecruitingStatsResponseDto;
}
