import z from 'zod';

import {
  AffindaEducationEntry,
  AffindaResumeData,
  AffindaWorkExperienceEntry,
  NormalizedCertificationEntry,
  NormalizedEducationEntry,
  NormalizedResumeData,
  normalizedResumeDataSchema,
  NormalizedWorkExperienceEntry,
} from '@/job/job-application/schemas';

const emailSchema = z.email();

function toText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function toStringArray(
  value: (string | null | undefined)[] | null | undefined,
): string[] {
  if (!value?.length) return [];
  return value
    .map((entry) => toText(entry))
    .filter((entry): entry is string => entry !== null);
}

function email(raw: AffindaResumeData): string | null {
  const value = toText(raw.contact?.emails?.[0]);
  if (!value) return null;

  try {
    return emailSchema.parse(value).toLowerCase();
  } catch {
    return null;
  }
}

function phone(raw: AffindaResumeData, index: number): string | null {
  const value = raw.contact?.phoneNumbers?.[index];
  // Prefer `formatted` (e.g. "+91 98765 43210"), falling back to `raw`.
  // Stored as the last 10 digits only — country codes, spaces, hyphens,
  // brackets and any other non-numeric characters are dropped. Numbers
  // with fewer than 10 digits are treated as invalid.
  const digits = (toText(value?.formatted) ?? toText(value?.raw) ?? '').replace(
    /\D/g,
    '',
  );
  return digits.length >= 10 ? digits.slice(-10) : null;
}

function linkedinUrl(raw: AffindaResumeData): string | null {
  const linkedin = raw.contact?.websites?.find(
    (site) => site.type === 'linkedin',
  );
  return toText(linkedin?.url);
}

function yearsOfExperience(raw: AffindaResumeData): number | null {
  const months = raw.employmentMetrics?.totalExperienceMonths;
  if (typeof months !== 'number') return null;
  return Math.round((months / 12) * 10) / 10;
}

function currentEmployer(raw: AffindaResumeData): string | null {
  const current = raw.workExperience?.find(
    (entry) => entry.dateRange?.end?.current === true,
  );
  return toText(current?.organization);
}

function education(entry: AffindaEducationEntry): NormalizedEducationEntry {
  return {
    organization: toText(entry.institution),
    degree: toText(entry.qualification),
    startDate: toText(entry.dateRange?.start?.date),
    endDate: toText(entry.dateRange?.end?.date),
    isCurrent: entry.dateRange?.end?.current === true,
  };
}

function workExperience(
  entry: AffindaWorkExperienceEntry,
): NormalizedWorkExperienceEntry {
  return {
    organization: toText(entry.organization),
    jobTitle: toText(entry.jobTitle),
    startDate: toText(entry.dateRange?.start?.date),
    endDate: toText(entry.dateRange?.end?.date),
    isCurrent: entry.dateRange?.end?.current === true,
  };
}

function certifications(
  raw: AffindaResumeData,
): NormalizedCertificationEntry[] {
  return (raw.certifications ?? []).flatMap(
    (entry): NormalizedCertificationEntry[] => {
      // A certification is only meaningful with a name — same rule the
      // previous name-only string[] mapping applied.
      const name = toText(entry.name);
      if (!name) return [];

      const date = toText(entry.date?.date);
      return [
        {
          date: date
            ? { date, precision: toText(entry.date?.precision) }
            : null,
          issuer: toText(entry.issuer),
          name,
        },
      ];
    },
  );
}

/**
 * Pure mapping layer between the self-hosted Affinda Resume Parser's raw
 * response (see affinda.types.ts — schema-v1 {data, meta}, NOT the cloud
 * API shape) and our own domain shape (NormalizedResumeData). Every output
 * field is an explicit `null` (never `undefined`, never the strings
 * "null"/"undefined") when the parser has no value for it.
 */
export function normalizeAffindaResumeData(
  raw: AffindaResumeData,
): NormalizedResumeData {
  // Parsed through the schema (rather than returned as a type-asserted
  // object literal) so a field that drifts from NormalizedResumeData's
  // shape fails loudly here instead of silently reaching contact/
  // job-application persistence.
  return normalizedResumeDataSchema.parse({
    firstName: toText(raw.person?.name?.given),
    middleName: toText(raw.person?.name?.middle),
    lastName: toText(raw.person?.name?.family),
    email: email(raw),
    phone: phone(raw, 0),
    alternatePhone: phone(raw, 1),
    linkedinUrl: linkedinUrl(raw),
    dob: toText(raw.person?.dateOfBirth?.date),
    city: toText(raw.person?.location?.city),
    state: toText(raw.person?.location?.state),
    country: toText(raw.person?.location?.country),
    postalCode: toText(raw.person?.location?.postalCode),
    yearsOfExperience: yearsOfExperience(raw),
    summary: toText(raw.summary),
    currentEmployer: currentEmployer(raw),
    skills: toStringArray(raw.skills?.map((skill) => skill.name)),
    languages: toStringArray(raw.languages?.map((language) => language.name)),
    websites: toStringArray(raw.contact?.websites?.map((site) => site.url)),
    certifications: certifications(raw),
    education: (raw.education ?? []).map((entry) => education(entry)),
    workExperience: (raw.workExperience ?? []).map((entry) =>
      workExperience(entry),
    ),
  });
}
