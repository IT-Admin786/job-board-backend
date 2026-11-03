import { ApiProperty, OmitType } from '@nestjs/swagger';

import { PreferredContactMethod } from '@/job/job-application/types';
import {
  BooleanField,
  EmailField,
  NameField,
  NumberField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { JobApplicationResponseDto } from './response-job-application.dto';

export class ApplicantAttachmentResponseDto {
  @UuidField({})
  jobAttachmentId: string;

  @StringField({ example: 'resume.pdf' })
  name: string;

  @UrlField({ example: 'https://example.com/resume.pdf' })
  attachmentUrl: string;

  @StringField({ example: 'application/pdf', nullable: true })
  mimeType: string | null;

  @NumberField({ example: 102400, nullable: true })
  size: number | null;
}

export class ApplicantJobResponseDto {
  @UuidField({})
  jobId: string;

  @StringField({ example: 'Software Developer' })
  title: string;
}

export class ApplicantReviewerResponseDto {
  @UuidField({})
  contactId: string;

  @NameField({ example: 'Sarah' })
  firstName: string;

  @NameField({ example: 'Chen', nullable: true })
  lastName: string | null;
}

// resume/coverLetter are urls on JobApplicationResponseDto; here they are
// the full attachment objects.
export class ApplicantDetailsResponseDto extends OmitType(
  JobApplicationResponseDto,
  ['resume', 'coverLetter'] as const,
) {
  @EmailField({ example: 'john@example.com', nullable: true })
  email: string | null;

  @StringField({ example: '9998887776', nullable: true })
  alternateMobile: string | null;

  @UrlField({ example: 'https://example.com/profile.jpg', nullable: true })
  profilePicture: string | null;

  // Postgres decimals are returned as strings, like ApplicantResponseDto.
  @StringField({ example: '6', nullable: true })
  yearsOfExperience: string | null;

  @StringField({ example: 'New York', nullable: true })
  city: string | null;

  @StringField({ example: 'NY', nullable: true })
  state: string | null;

  @StringField({ example: 'United States', nullable: true })
  country: string | null;

  @StringField({ example: '10001', nullable: true })
  postalCode: string | null;

  @BooleanField({ example: true, nullable: true })
  isAuthorizedToWork: boolean | null;

  @BooleanField({ example: true, nullable: true })
  willingToRelocate: boolean | null;

  @StringField({ example: 'Referral', nullable: true })
  referralSource: string | null;

  @StringField({
    example: PreferredContactMethod.BOTH,
    enum: PreferredContactMethod,
  })
  preferredContactMethod: PreferredContactMethod;

  @ApiProperty({ type: ApplicantAttachmentResponseDto, nullable: true })
  resume: ApplicantAttachmentResponseDto | null;

  @ApiProperty({ type: ApplicantAttachmentResponseDto, nullable: true })
  coverLetter: ApplicantAttachmentResponseDto | null;

  @ApiProperty({ type: ApplicantJobResponseDto })
  job: ApplicantJobResponseDto;

  @ApiProperty({ type: ApplicantReviewerResponseDto, nullable: true })
  reviewer: ApplicantReviewerResponseDto | null;
}
