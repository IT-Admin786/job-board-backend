import { Injectable } from '@nestjs/common';
import z from 'zod';

import {
  AffindaEducationEntry,
  AffindaResumeData,
  AffindaWorkExperienceEntry,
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

/**
 * Pure mapping layer between the self-hosted Affinda Resume Parser's raw
 * response (see affinda.types.ts — schema-v1 {data, meta}, NOT the cloud
 * API shape) and our own domain shape (NormalizedResumeData). Every output
 * field is an explicit `null` (never `undefined`, never the strings
 * "null"/"undefined") when the parser has no value for it.
 */
@Injectable()
export class ResumeNormalizerService {
  normalize(raw: AffindaResumeData): NormalizedResumeData {
    // Parsed through the schema (rather than returned as a type-asserted
    // object literal) so a field that drifts from NormalizedResumeData's
    // shape fails loudly here instead of silently reaching contact/
    // job-application persistence.
    return normalizedResumeDataSchema.parse({
      firstName: toText(raw.person?.name?.given),
      middleName: toText(raw.person?.name?.middle),
      lastName: toText(raw.person?.name?.family),
      email: this.email(raw),
      phone: this.phone(raw, 0),
      alternatePhone: this.phone(raw, 1),
      linkedinUrl: this.linkedinUrl(raw),
      dob: toText(raw.person?.dateOfBirth?.date),
      city: toText(raw.person?.location?.city),
      state: toText(raw.person?.location?.state),
      country: toText(raw.person?.location?.country),
      postalCode: toText(raw.person?.location?.postalCode),
      yearsOfExperience: this.yearsOfExperience(raw),
      summary: toText(raw.summary),
      currentEmployer: this.currentEmployer(raw),
      skills: toStringArray(raw.skills?.map((skill) => skill.name)),
      languages: toStringArray(raw.languages?.map((language) => language.name)),
      websites: toStringArray(raw.contact?.websites?.map((site) => site.url)),
      certifications: toStringArray(
        raw.certifications?.map((certification) => certification.name),
      ),
      education: (raw.education ?? []).map((entry) => this.education(entry)),
      workExperience: (raw.workExperience ?? []).map((entry) =>
        this.workExperience(entry),
      ),
    });
  }

  private email(raw: AffindaResumeData): string | null {
    const email = toText(raw.contact?.emails?.[0]);
    if (!email) return null;

    try {
      return emailSchema.parse(email).toLowerCase();
    } catch {
      return null;
    }
  }

  private phone(raw: AffindaResumeData, index: number): string | null {
    const phone = raw.contact?.phoneNumbers?.[index];
    // `formatted` is the complete number including country code (e.g.
    // "+91 98765 43210") — preferred over `raw` so the full number is
    // always preserved, never sliced/truncated. Fall back to `raw` only
    // when the parser could not produce a formatted version.
    return toText(phone?.formatted) ?? toText(phone?.raw);
  }

  private linkedinUrl(raw: AffindaResumeData): string | null {
    const linkedin = raw.contact?.websites?.find(
      (site) => site.type === 'linkedin',
    );
    return toText(linkedin?.url);
  }

  private yearsOfExperience(raw: AffindaResumeData): number | null {
    const months = raw.employmentMetrics?.totalExperienceMonths;
    if (typeof months !== 'number') return null;
    return Math.round((months / 12) * 10) / 10;
  }

  private currentEmployer(raw: AffindaResumeData): string | null {
    const current = raw.workExperience?.find(
      (entry) => entry.dateRange?.end?.current === true,
    );
    return toText(current?.organization);
  }

  private education(entry: AffindaEducationEntry): NormalizedEducationEntry {
    return {
      organization: toText(entry.institution),
      degree: toText(entry.qualification),
      startDate: toText(entry.dateRange?.start?.date),
      endDate: toText(entry.dateRange?.end?.date),
      isCurrent: entry.dateRange?.end?.current === true,
    };
  }

  private workExperience(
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
}
