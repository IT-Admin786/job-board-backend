import { ApiProperty, PickType } from '@nestjs/swagger';

import { ContactAddressResponseDto } from '@/auth/contact-addresses/dto';
import { ContactCertificationResponseDto } from '@/auth/contact-certifications/dto';
import { ContactEducationResponseDto } from '@/auth/contact-educations/dto';
import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import {
  EmailField,
  MobileField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { ContactResponseDto } from './response-contact.dto';

export class CandidateApplicationAutofillAddressResponseDto extends PickType(
  ContactAddressResponseDto,
  [
    'addressLine1',
    'addressLine2',
    'country',
    'countryCode',
    'state',
    'stateCode',
    'city',
    'zipCode',
    'location',
  ] as const,
) {}

export class CandidateApplicationAutofillEducationResponseDto extends PickType(
  ContactEducationResponseDto,
  [
    'nameOfSchool',
    'educationLevel',
    'address',
    'degree',
    'gpa',
    'graduationDate',
    'isCurrentlyPersuing',
  ] as const,
) {}

export class CandidateApplicationAutofillEmploymentHistoryResponseDto extends PickType(
  ContactEmploymentHistoryResponseDto,
  [
    'schoolName',
    'title',
    'description',
    'fromDate',
    'toDate',
    'currentlyWorking',
  ] as const,
) {}

export class CandidateApplicationAutofillCertificationResponseDto extends PickType(
  ContactCertificationResponseDto,
  [
    'certificationAreaId',
    'certificationArea',
    'certificateId',
    'issueDate',
    'expirationDate',
    'doesNotExpire',
    'address',
  ] as const,
) {}

// The candidate's saved data for the fields of the job application form
// (CreateJobApplicationDto), plus their primary resume and latest cover letter.
export class CandidateApplicationAutofillResponseDto extends PickType(
  ContactResponseDto,
  [
    'firstName',
    'lastName',
    'linkedinUrl',
    'gender',
    'preferredContactMethod',
  ] as const,
) {
  @EmailField({ example: 'irshad.kurawale@gmail.com', nullable: true })
  email: string | null;

  @MobileField({ example: '5432987654', nullable: true })
  primaryMobile: string | null;

  @ApiProperty({
    type: CandidateApplicationAutofillAddressResponseDto,
    nullable: true,
    description: 'home address',
  })
  address: CandidateApplicationAutofillAddressResponseDto | null;

  @ApiProperty({ type: [CandidateApplicationAutofillEducationResponseDto] })
  educations: CandidateApplicationAutofillEducationResponseDto[];

  @ApiProperty({
    type: [CandidateApplicationAutofillEmploymentHistoryResponseDto],
  })
  employmentHistories: CandidateApplicationAutofillEmploymentHistoryResponseDto[];

  @ApiProperty({ type: [CandidateApplicationAutofillCertificationResponseDto] })
  certifications: CandidateApplicationAutofillCertificationResponseDto[];

  @UrlField({
    example: 'https://cdn.example.com/resumes/resume.pdf',
    description: 'primary resume',
    nullable: true,
  })
  resumeUrl: string | null;

  @UuidField({
    description:
      'latest saved cover letter, sent back as coverLetterDocumentId',
    nullable: true,
  })
  coverLetterDocumentId: string | null;

  @UrlField({
    example: 'https://cdn.example.com/cover-letters/cover-letter.pdf',
    description: 'latest saved cover letter',
    nullable: true,
  })
  coverLetterUrl: string | null;
}
