import { ApiProperty, OmitType, PickType } from '@nestjs/swagger';

import { ContactEducationResponseDto } from '@/auth/contact-educations/dto';
import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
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

// Summary, key skills, availability, work mode and salary aren't captured
// on the application yet and are returned as null.
export class ApplicantDetailsResponseDto extends ApplicantProfileResponseDto {
  @StringField({
    example:
      'Special education teacher with 6 years of experience supporting students with diverse learning needs.',
    nullable: true,
  })
  summary: string | null;

  @ApiProperty({
    type: [String],
    nullable: true,
    example: ['IEP planning', 'Behavior management', 'ABA'],
  })
  keySkills: string[] | null;

  @StringField({ example: 'Immediately', nullable: true })
  availability: string | null;

  @StringField({ example: 'Hybrid', nullable: true })
  workModePreference: string | null;

  @StringField({ example: '$60,000 - $70,000', nullable: true })
  salaryExpectation: string | null;

  @StringField({
    example: 'New York, NY, United States, 10001',
    nullable: true,
  })
  address: string | null;

  // From the applicant's contact profile; empty for guest applicants.
  @ApiProperty({ type: [ApplicantWorkExperienceResponseDto] })
  workExperience: ApplicantWorkExperienceResponseDto[];

  // From the applicant's contact profile; empty for guest applicants.
  @ApiProperty({ type: [ApplicantEducationResponseDto] })
  education: ApplicantEducationResponseDto[];
}
