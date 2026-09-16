import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ResumeParseStatusEnum } from '@/job/types';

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

  @ApiPropertyOptional({
    example: 'https://www.linkedin.com/in/rohan-sharma',
    nullable: true,
  })
  linkedinUrl: string | null;

  @ApiPropertyOptional({ example: '1990-01-15', nullable: true })
  dob: string | null;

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

  @ApiProperty({ type: [String] })
  certifications: string[];

  @ApiProperty({ type: [NormalizedEducationEntryDto] })
  education: NormalizedEducationEntryDto[];

  @ApiProperty({ type: [NormalizedWorkExperienceEntryDto] })
  workExperience: NormalizedWorkExperienceEntryDto[];
}

export class ResumeUploadResponseDto {
  @ApiPropertyOptional({
    example: '3c1b6b0e-2a3e-4a8a-9b1c-1a2b3c4d5e6f',
    nullable: true,
    description:
      'Null when the resume was uploaded standalone (no jobApplicationId given).',
  })
  applicationId: string | null;

  @ApiProperty({ type: ResumeUploadResumeDto })
  resume: ResumeUploadResumeDto;

  @ApiPropertyOptional({
    type: ResumeUploadCandidateDto,
    nullable: true,
    description: 'Null when Affinda parsing failed — see resume.status.',
  })
  candidate: ResumeUploadCandidateDto | null;
}
