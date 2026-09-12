import { ResumeApplicantDataDto } from '@/job/job-application/dto/resume-applicant-data.dto';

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
 * Fields the resume parser can extract. This is exactly the shape of
 * ResumeApplicantDataDto (the API response DTO) — both describe the same
 * whitelisted subset of JobApplicationEntity-shaped fields, so parsed resume
 * data can be returned directly as the response with no field-by-field
 * mapping step. See ResumeApplicantDataDto for which entity column (if any)
 * each field maps to and why gender/dob/linkedinUrl are only ever populated
 * from an explicit, unambiguous cue in the resume text — never inferred or
 * fabricated.
 *
 * The type allows omitting a key (Partial<>), but in practice
 * ResumeParserService.parse()/buildEmptyResult() always set every one of
 * these keys explicitly to either a real value or null — never undefined,
 * and never omitted.
 */
export type ParsedResumeFields = Partial<ResumeApplicantDataDto>;
