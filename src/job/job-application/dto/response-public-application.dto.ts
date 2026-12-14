import { ApiProperty } from '@nestjs/swagger';

import { JobApplicationStatusEnum } from '@/job/types';
import {
  DateField,
  EmailField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { ApplicantAttachmentResponseDto } from './response-applicant-details.dto';

// What a guest sees of their own application right after saving it.
export class JobApplicationPublicResponse {
  @UuidField({})
  jobApplicationId: string;

  @UuidField({ description: 'id of the job this application belongs to' })
  jobId: string;

  @NameField({ example: 'John', nullable: true })
  firstName: string | null;

  @NameField({ example: 'Doe', nullable: true })
  lastName: string | null;

  @EmailField({ example: 'john.doe@example.com', nullable: true })
  email: string | null;

  @StringField({ example: '9998887777', nullable: true })
  primaryMobile: string | null;

  @UrlField({
    example: 'https://www.linkedin.com/in/john-doe',
    nullable: true,
  })
  linkedinUrl: string | null;

  @StringField({
    description:
      'draft while the job has screening questions left to answer, applied once submitted',
    example: JobApplicationStatusEnum.APPLIED,
    enum: JobApplicationStatusEnum,
  })
  status: JobApplicationStatusEnum;

  @DateField({ description: 'null while a draft', nullable: true })
  appliedAt: Date | null;

  @ApiProperty({ type: ApplicantAttachmentResponseDto, nullable: true })
  resume: ApplicantAttachmentResponseDto | null;

  @ApiProperty({ type: ApplicantAttachmentResponseDto, nullable: true })
  coverLetter: ApplicantAttachmentResponseDto | null;
}

export class JobApplicationPublicSaveResponse {
  @ApiProperty({ type: JobApplicationPublicResponse })
  application: JobApplicationPublicResponse;

  @StringField({
    description:
      'pass it back to update this application; valid for 20 minutes',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWUsImlhdCI6MTUxNjIzOTAyMn0.KMUFsIDTnFmyG3nMiGM6H9FNFUROf3wh7SmqJp-QV30',
  })
  token: string;
}
