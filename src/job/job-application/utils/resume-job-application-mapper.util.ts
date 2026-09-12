import { ResumeApplicantDataDto } from '@/job/job-application/dto/resume-applicant-data.dto';
import { ParsedResumeFields } from '@/job/job-application/types';

/**
 * Explicitly maps parsed resume data onto the approved response subset.
 * Most properties here correspond to a real job_applications column —
 * nothing about those is invented. gender/dob are included only because the
 * parser only ever populates them from an explicit, unambiguous label in the
 * resume text (never inferred) — see ResumeParserService. email has no
 * job_applications column at all but is included as a parser-only field
 * because this resume-read step explicitly requires it (see
 * ResumeApplicantDataDto). skills is deliberately not mapped — not required
 * for this step. Other workflow/legal columns (status, reviewedBy,
 * agreeToTerms, eSignature, socialSecurityNumber, ...) are still never
 * populated from resume content.
 */
export function mapParsedResumeToJobApplicationFields(
  parsed: ParsedResumeFields,
): ResumeApplicantDataDto {
  return {
    firstName: parsed.firstName ?? undefined,
    middleName: parsed.middleName ?? undefined,
    lastName: parsed.lastName ?? undefined,
    email: parsed.email ?? undefined,
    primaryMobile: parsed.primaryMobile ?? undefined,
    alternateMobile: parsed.alternateMobile ?? undefined,
    yearsOfExperience: parsed.yearsOfExperience ?? undefined,
    gender: parsed.gender ?? undefined,
    dob: parsed.dob ?? undefined,
    linkedinUrl: parsed.linkedinUrl ?? undefined,
  };
}
