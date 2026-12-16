import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';

import { ResumeParseStatusEnum } from '@/job/types';
import { NameField, StringField } from '@/shared/decorators';

export class ResumeUploadResumeDto {
  @ApiProperty({ example: '3c1b6b0e-2a3e-4a8a-9b1c-1a2b3c4d5e6f' })
  attachmentId: string;

  @ApiProperty({ example: 'resume.pdf' })
  filename: string;

  @ApiProperty({ example: 'application/pdf' })
  mimeType: string;

  @ApiProperty({ example: 245_760 })
  size: number;

  @ApiProperty({
    enum: ResumeParseStatusEnum,
    example: ResumeParseStatusEnum.PARSED,
  })
  status: ResumeParseStatusEnum;

  @ApiPropertyOptional({ example: '2026-09-15T08:07:23.337Z', nullable: true })
  parsedAt: Date | null;
}

class NormalizedEducationEntryDto {
  @ApiPropertyOptional({
    example: 'Indian Institute of Technology',
    nullable: true,
  })
  organization: string | null;

  @ApiPropertyOptional({
    example: 'B.Tech in Computer Science',
    nullable: true,
  })
  degree: string | null;

  @ApiPropertyOptional({ example: '2014-01-01', nullable: true })
  startDate: string | null;

  @ApiPropertyOptional({ example: '2018-01-01', nullable: true })
  endDate: string | null;

  @ApiProperty({ example: false })
  isCurrent: boolean;
}

class NormalizedWorkExperienceEntryDto {
  @ApiPropertyOptional({ example: 'Acme Technologies', nullable: true })
  organization: string | null;

  @ApiPropertyOptional({ example: 'Senior Software Engineer', nullable: true })
  jobTitle: string | null;

  @ApiPropertyOptional({ example: '2021-01-01', nullable: true })
  startDate: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  endDate: string | null;

  @ApiProperty({ example: true })
  isCurrent: boolean;
}

class NormalizedCertificationDateDto {
  @StringField({ example: '2022-01-01' })
  date: string;

  @StringField({
    example: 'year',
    optional: true,
    description:
      'Which parts of date are known: "year", "month" or "day". "2022-01-01" with precision "year" means 2022.',
  })
  precision?: string | null;
}

class NormalizedCertificationEntryDto {
  @ApiPropertyOptional({ type: NormalizedCertificationDateDto, nullable: true })
  date: NormalizedCertificationDateDto | null;

  @StringField({ example: 'Amazon Web Services', optional: true })
  issuer?: string | null;

  @NameField({ example: 'AWS Certified Solutions Architect, Associate.' })
  name: string;
}

export class ResumeUploadCandidateDto {
  @ApiPropertyOptional({ example: 'Rohan', nullable: true })
  firstName: string | null;

  @ApiPropertyOptional({ example: 'Kumar', nullable: true })
  middleName: string | null;

  @ApiPropertyOptional({ example: 'Sharma', nullable: true })
  lastName: string | null;

  @ApiPropertyOptional({ example: 'rohan.sharma@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '+919876543210', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  alternatePhone: string | null;

  @ApiPropertyOptional({
    example: 'https://www.linkedin.com/in/rohan-sharma',
    nullable: true,
  })
  linkedinUrl: string | null;

  @ApiPropertyOptional({ example: '1990-01-15', nullable: true })
  dob: string | null;

  @ApiPropertyOptional({ example: 'Mumbai', nullable: true })
  city: string | null;

  @ApiPropertyOptional({ example: 'Maharashtra', nullable: true })
  state: string | null;

  @ApiPropertyOptional({ example: 'India', nullable: true })
  country: string | null;

  @ApiPropertyOptional({ example: '400001', nullable: true })
  postalCode: string | null;

  @ApiPropertyOptional({ example: 6, nullable: true })
  yearsOfExperience: number | null;

  @ApiPropertyOptional({ nullable: true })
  summary: string | null;

  @ApiPropertyOptional({ example: 'Acme Technologies', nullable: true })
  currentEmployer: string | null;

  @ApiProperty({ type: [String], example: ['Node.js', 'TypeScript'] })
  skills: string[];

  @ApiProperty({ type: [String], example: ['English', 'Hindi'] })
  languages: string[];

  @ApiProperty({ type: [String] })
  websites: string[];

  @ApiProperty({ type: [NormalizedCertificationEntryDto] })
  certifications: NormalizedCertificationEntryDto[];

  @ApiProperty({ type: [NormalizedEducationEntryDto] })
  education: NormalizedEducationEntryDto[];

  @ApiProperty({ type: [NormalizedWorkExperienceEntryDto] })
  workExperience: NormalizedWorkExperienceEntryDto[];
}

export class ResumeUploadResponseDto {
  @ApiProperty({
    example: '3c1b6b0e-2a3e-4a8a-9b1c-1a2b3c4d5e6f',
  })
  applicationId: string;

  @ApiProperty({ type: ResumeUploadResumeDto })
  resume: ResumeUploadResumeDto;

  @ApiPropertyOptional({
    type: ResumeUploadCandidateDto,
    nullable: true,
    description: 'Null when Affinda parsing failed — see resume.status.',
  })
  candidate: ResumeUploadCandidateDto | null;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description:
      'The auth.contacts contact_id linked to this application, if a matching contact was found by email.',
  })
  contactId: string | null;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description:
      'Non-null only when the candidate could not be linked to a contact (e.g. no matching contact exists yet — automatic contact creation from a resume is not currently supported). Explains why contactId is null.',
  })
  contactSyncNote: string | null;
}

export class ResumeUploadPublicResponseDto extends OmitType(
  ResumeUploadResponseDto,
  ['contactId', 'contactSyncNote'],
) {
  @StringField({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiYWRtaW4iOnRydWUsImlhdCI6MTUxNjIzOTAyMn0.KMUFsIDTnFmyG3nMiGM6H9FNFUROf3wh7SmqJp-QV30',
  })
  token: string;
}
