import { GenderEnum } from '@/shared/types';

export enum ResumeFileFormatEnum {
  PDF = 'pdf',
  DOC = 'doc',
  DOCX = 'docx',
  JPEG = 'jpeg',
  PNG = 'png',
  GIF = 'gif',
  TXT = 'txt',
  RTF = 'rtf',
}

export enum TextExtractionStatusEnum {
  SUCCESS = 'SUCCESS',
  OCR_REQUIRED = 'OCR_REQUIRED',
  OCR_NOT_AVAILABLE = 'OCR_NOT_AVAILABLE',
}

export interface ResumeTextExtractionResult {
  status: TextExtractionStatusEnum;
  text: string;
}

export interface ValidatedResumeFile {
  format: ResumeFileFormatEnum;
  fileName: string;
}

/**
 * Fields the resume parser can extract. Most are named and shaped to match
 * their counterparts on JobApplicationEntity
 * (src/job/entity/job-applications.entity.ts) so they can be mapped onto the
 * real job_applications columns without inventing anything:
 * firstName/middleName/lastName, primaryMobile, alternateMobile,
 * yearsOfExperience, gender and dob all exist on that entity. Mobile numbers
 * are digits-only, matching the real columns' persisted format (see
 * MobileColumn). Country codes are not extracted — not required for this
 * feature.
 *
 * email has no job_applications column (it belongs to the separate
 * ContactEntity) but is included as a parser-only field because this
 * resume-read step explicitly requires it — see ResumeApplicantDataDto for
 * the same note on the response side. skills is deliberately NOT included —
 * it has no column anywhere in the schema and isn't required for this step.
 *
 * gender and dob are ONLY ever populated from an explicit, unambiguous label
 * in the resume text (e.g. "Gender: Female", "Date of Birth: 1990-01-15") —
 * never inferred from a name, photo, or any other circumstantial cue. See
 * ResumeParserService.extractGender/extractDob.
 *
 * linkedinUrl has no job_applications column of its own required by resume
 * parsing — it maps to JobApplicationEntity.linkedinUrl when present. It is
 * only ever populated from an actual LinkedIn profile URL found in the text
 * (with or without a scheme/"www." prefix) — never fabricated.
 */
export interface ParsedResumeFields {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  email: string | null;
  primaryMobile: string | null;
  alternateMobile: string | null;
  yearsOfExperience: number | null;
  gender: GenderEnum | null;
  dob: string | null;
  linkedinUrl: string | null;
}
