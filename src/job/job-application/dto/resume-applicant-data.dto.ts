import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  DateField,
  MobileField,
  NameField,
  NumberField,
  StringField,
  UrlField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

/**
 * Whitelisted view of a parsed resume, restricted to fields that either
 * exist on JobApplicationEntity (src/job/entity/job-applications.entity.ts)
 * or are explicitly required for this resume-read step. The parser may
 * compute other information internally, but only these fields are ever
 * allowed to reach the API response — see ResumeUploadService.
 *
 * email has no job_applications column (it belongs to the separate
 * ContactEntity) but is included as a parser-only field because this step
 * explicitly requires it. skills is deliberately NOT included — it has no
 * column anywhere in the schema and isn't required for this step.
 *
 * gender/dob are included because the parser only ever populates them from
 * an explicit, unambiguous label in the resume text (e.g. "Gender: Female",
 * "Date of Birth: 1990-01-15") — never inferred from a name, photo, or any
 * other circumstantial cue. See ResumeParserService.extractGender/extractDob.
 *
 * Other workflow/legal job_applications columns (status, reviewedBy,
 * reviewedAt, appliedAt, remark, agreeToTerms, eSignature,
 * socialSecurityNumber, ethnicity, referralSource, isAuthorizedToWork,
 * willingToRelocate, hasWorkedHereBefore) are intentionally never populated
 * here — none of them can be honestly derived from resume content.
 *
 * Every field below is `T | null`: the resume parser (ResumeParserService)
 * always returns an explicit null for data it could not extract, and this
 * DTO is exactly ParsedResumeFields (see types/resume.ts), so that value
 * flows straight into the response with no field-by-field conversion step.
 */
export class ResumeApplicantDataDto {
  @NameField({
    example: 'John',
    description: 'Maps to JobApplicationEntity.firstName.',
    optional: true,
  })
  firstName?: string | null;

  @NameField({
    example: 'D',
    description: 'Maps to JobApplicationEntity.middleName.',
    optional: true,
  })
  middleName?: string | null;

  @NameField({
    example: 'Doe',
    description: 'Maps to JobApplicationEntity.lastName.',
    optional: true,
  })
  lastName?: string | null;

  @ApiPropertyOptional({
    example: 'john.smith@example.com',
    nullable: true,
    description:
      'Not a job_applications column (email belongs to ContactEntity) — included because this resume-read step explicitly requires it. EmailField is not used here: its lowercase-transform decorator assumes a non-null string, which is unsafe for a field that is legitimately null whenever OCR/parsing finds no email.',
  })
  email?: string | null;

  @MobileField({
    example: '5551234567',
    description: 'Maps to JobApplicationEntity.primaryMobile.',
    optional: true,
  })
  primaryMobile?: string | null;

  @MobileField({
    example: '5559876543',
    description: 'Maps to JobApplicationEntity.alternateMobile.',
    optional: true,
  })
  alternateMobile?: string | null;

  @NumberField({
    example: 5,
    description: 'Maps to JobApplicationEntity.yearsOfExperience.',
    optional: true,
  })
  yearsOfExperience?: number | null;

  @ApiPropertyOptional({
    enum: GenderEnum,
    example: GenderEnum.FEMALE,
    nullable: true,
    description:
      'Maps to JobApplicationEntity.gender. Only populated from an explicit "Gender:"/"Sex:" label in the resume — never inferred.',
  })
  gender?: GenderEnum | null;

  @DateField({
    example: '1990-01-15',
    description:
      'Maps to JobApplicationEntity.dob. Only populated from an explicit "Date of Birth:"/"DOB:" label with an unambiguous format — never inferred.',
    optional: true,
  })
  dob?: string | null;

  @StringField({
    description:
      'Maps to JobApplicationEntity.coverLetter. A resume is not a cover letter, so this is always undefined — the parser never populates it.',
    optional: true,
  })
  coverLetter?: string;

  @UrlField({
    example: 'https://www.linkedin.com/in/john-doe',
    description:
      'Maps to JobApplicationEntity.linkedinUrl. Only populated from an actual LinkedIn profile URL found in the resume text — never fabricated.',
    optional: true,
  })
  linkedinUrl?: string | null;
}
