import { ApiProperty } from '@nestjs/swagger';

import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import { JobResponseDto } from '@/job/jobs/dto';
import { StringField } from '@/shared/decorators';
import { JobApplicationResponseDto } from './response-job-application.dto';

export class ApplicantResponseDto extends JobApplicationResponseDto {
  // Postgres decimals are returned as strings, like gpa.
  @StringField({ example: '4.5', nullable: true })
  yearsOfExperience: string | null;

  @StringField({ example: 'Austin', nullable: true })
  city: string | null;

  @StringField({ example: 'Texas', nullable: true })
  state: string | null;

  @StringField({ example: 'United States', nullable: true })
  country: string | null;

  @ApiProperty({
    type: [ContactEmploymentHistoryResponseDto],
    description:
      "only the candidate's most recent position (empty when none); its title is the designation",
  })
  employmentHistories: ContactEmploymentHistoryResponseDto[];

  @ApiProperty({ type: JobResponseDto })
  job: JobResponseDto;
}
