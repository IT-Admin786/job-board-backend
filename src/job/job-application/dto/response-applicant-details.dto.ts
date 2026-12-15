import { ApiProperty, OmitType, PickType } from '@nestjs/swagger';

import { ContactEducationResponseDto } from '@/auth/contact-educations/dto';
import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import {
  BooleanField,
  EmailField,
  NameField,
  NumberField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { PreferredContactMethod } from '@/shared/types';
import { ApplicantNavigationResponseDto } from './response-applicant-navigation.dto';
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

export class ApplicantWorkExperienceResponseDto extends PickType(
  ContactEmploymentHistoryResponseDto,
  [
    'contactEmploymentHistoryId',
    'title',
    'schoolName',
    'employerName',
    'employerCity',
    'employerState',
    'fromDate',
    'toDate',
    'currentlyWorking',
    'description',
  ] as const,
) {}

export class ApplicantEducationResponseDto extends PickType(
  ContactEducationResponseDto,
  [
    'contactEducationId',
    'educationLevel',
    'nameOfSchool',
    'typeOfSchool',
    'degree',
    'state',
    'graduationDate',
    'isCurrentlyPersuing',
  ] as const,
) {}

// Fields shared by the employer and candidate application details.
// resume/coverLetter are urls on JobApplicationResponseDto; here they are
// the full attachment objects.
export class ApplicantProfileResponseDto extends OmitType(
  JobApplicationResponseDto,
  ['resume', 'coverLetter'] as const,
) {
  @EmailField({ example: 'john@example.com', nullable: true })
  email: string | null;

  @StringField({ example: '9998887776', nullable: true })
  alternateMobile: string | null;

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

export class ApplicantContactResponseDto {
  @UrlField({ example: 'https://example.com/profile.jpg', nullable: true })
  profileUrl: string | null;

  @ApiProperty({ type: [ApplicantWorkExperienceResponseDto], nullable: true })
  employmentHistories: ApplicantWorkExperienceResponseDto[] | null;

  @ApiProperty({ type: [ApplicantEducationResponseDto], nullable: true })
  educations: ApplicantEducationResponseDto[] | null;
}

export class ApplicantDetailsResponseDto extends ApplicantProfileResponseDto {
  // The applicant's contact profile; null for guest applicants.
  @ApiProperty({ type: ApplicantContactResponseDto, nullable: true })
  contact: ApplicantContactResponseDto | null;

  @ApiProperty({ type: ApplicantNavigationResponseDto })
  navigation: ApplicantNavigationResponseDto;
}
