import { ApiProperty } from '@nestjs/swagger';

import { JobApplicationStatusEnum } from '@/job/types';
import {
  DateField,
  NameField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class ApplicantJobResponseDto {
  @UuidField({})
  jobId: string;

  @StringField({ example: 'Special Education Teacher' })
  title: string;
}

// Only what the applicants list shows; contact details and other personal
// fields stay on the application detail endpoints.
export class ApplicantResponseDto {
  @UuidField({})
  jobApplicationId: string;

  @UuidField({
    description: 'contact id of the candidate; null for guest applications',
    nullable: true,
  })
  contactId: string | null;

  @NameField({ example: 'Jane', nullable: true })
  firstName: string | null;

  @NameField({ example: 'D', nullable: true })
  middleName: string | null;

  @NameField({ example: 'Doe', nullable: true })
  lastName: string | null;

  @StringField({
    description: 'title of the most recent position in the application',
    example: 'Special Education Teacher',
    nullable: true,
  })
  designation: string | null;

  @NumberField({ example: 4.5, nullable: true })
  yearsOfExperience: number | null;

  @StringField({ example: JobApplicationStatusEnum.APPLIED })
  status: JobApplicationStatusEnum;

  @DateField({ nullable: true })
  appliedAt: Date | null;

  @StringField({ example: 'Austin', nullable: true })
  city: string | null;

  @StringField({ example: 'Texas', nullable: true })
  state: string | null;

  @StringField({ example: 'United States', nullable: true })
  country: string | null;

  @ApiProperty({ type: ApplicantJobResponseDto })
  job: ApplicantJobResponseDto;
}
