import { ApiProperty, PickType } from '@nestjs/swagger';

import { CreatePublicJobEmploymentHistoryDto } from '@/job/job-employment-histories/dto';
import { JobResponseDto } from '@/job/jobs/dto';
import { NumberField, StringField } from '@/shared/decorators';
import { JobApplicationResponseDto } from './response-job-application.dto';

export class ApplicantEmploymentHistoryResponseDto extends PickType(
  CreatePublicJobEmploymentHistoryDto,
  ['title', 'fromDate', 'toDate', 'currentlyWorking'],
) {}

export class ApplicantResponseDto extends JobApplicationResponseDto {
  @NumberField({ example: 4.5, nullable: true })
  yearsOfExperience: number | null;

  @StringField({ example: 'Austin', nullable: true })
  city: string | null;

  @StringField({ example: 'Texas', nullable: true })
  state: string | null;

  @StringField({ example: 'United States', nullable: true })
  country: string | null;

  @ApiProperty({
    type: [ApplicantEmploymentHistoryResponseDto],
    description:
      "only the candidate's most recent position (empty when none); its title is the designation",
  })
  employmentHistories: ApplicantEmploymentHistoryResponseDto[];

  @ApiProperty({ type: JobResponseDto })
  job: JobResponseDto;
}
