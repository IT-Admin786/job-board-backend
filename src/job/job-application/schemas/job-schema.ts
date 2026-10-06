import z from 'zod';

/**
 * Raw response shapes for the self-hosted Affinda Resume Parser
 * (POST /v1/parse, schema-v1 {data, meta} envelope) — only the fields this
 * project consumes. Verified against a real running container (see the
 * JBB-46 PR description for how): `docker run -p 8080:8080
 * affinda/resume-parser:latest`, then POST a real resume and inspect
 * GET /docs/API.html served by the container itself for the authoritative
 * reference. Every field is optional/nullable because the parser emits
 * `null` for absent scalars/objects and `[]` for absent collections.
 *
 * This is a different product/schema than Affinda's cloud API — do not
 * confuse this with the v2 cloud `/resumes` response shape.
 *
 * Defined as Zod schemas (rather than plain interfaces) so the response
 * from an external, untrusted process is actually validated before this
 * app trusts its shape — see AffindaResumeParserService.parse(), which
 * calls affindaParseResponseSchema.safeParse() instead of blindly casting
 * the parsed JSON body. Every type below is inferred from its schema, so
 * the two can never drift apart. `z.object()` ignores unknown keys by
 * default, so fields the real response has but this app doesn't use are
 * silently dropped rather than rejected — only fields
 * normalizeAffindaResumeData() actually reads are modeled here.
 */

const affindaNameSchema = z.object({
  given: z.string().nullish(),
  middle: z.string().nullish(),
  family: z.string().nullish(),
});
export type AffindaName = z.infer<typeof affindaNameSchema>;

const affindaDatePointSchema = z.object({
  date: z.string().nullish(),
  precision: z.string().nullish(),
  current: z.boolean().nullish(),
});
export type AffindaDatePoint = z.infer<typeof affindaDatePointSchema>;

const affindaDateRangeSchema = z.object({
  start: affindaDatePointSchema.nullish(),
  end: affindaDatePointSchema.nullish(),
  durationMonths: z.number().nullish(),
});
export type AffindaDateRange = z.infer<typeof affindaDateRangeSchema>;

const affindaLocationSchema = z.object({
  raw: z.string().nullish(),
  formatted: z.string().nullish(),
  city: z.string().nullish(),
  state: z.string().nullish(),
  country: z.string().nullish(),
  countryCode: z.string().nullish(),
  // Only present for text-extracted resumes with an unambiguous postal
  // code — the parser omits it rather than guess (e.g. on noisy OCR text).
  postalCode: z.string().nullish(),
});
export type AffindaLocation = z.infer<typeof affindaLocationSchema>;

const affindaPersonSchema = z.object({
  name: affindaNameSchema.nullish(),
  // NOT a plain string, despite how it reads — verified against the real
  // container: {"date": "1990-01-15", "precision": "day"}, same shape as
  // AffindaDatePoint used elsewhere for date ranges.
  dateOfBirth: affindaDatePointSchema.nullish(),
  location: affindaLocationSchema.nullish(),
});
export type AffindaPerson = z.infer<typeof affindaPersonSchema>;

const affindaPhoneNumberSchema = z.object({
  raw: z.string().nullish(),
  // Fully-formatted, complete number including country code (e.g.
  // "+91 98765 43210") — always prefer this over `raw` when normalizing so
  // the complete number is preserved (see normalizeAffindaResumeData()).
  formatted: z.string().nullish(),
  nationalNumber: z.string().nullish(),
  countryCode: z.string().nullish(),
  callingCode: z.number().nullish(),
});
export type AffindaPhoneNumber = z.infer<typeof affindaPhoneNumberSchema>;

const affindaWebsiteSchema = z.object({
  url: z.string().nullish(),
  domain: z.string().nullish(),
  // The parser tags recognized sites explicitly (observed value:
  // "linkedin") — no need to pattern-match the URL ourselves.
  type: z.string().nullish(),
});
export type AffindaWebsite = z.infer<typeof affindaWebsiteSchema>;

const affindaContactSchema = z.object({
  emails: z.array(z.string()).nullish(),
  phoneNumbers: z.array(affindaPhoneNumberSchema).nullish(),
  websites: z.array(affindaWebsiteSchema).nullish(),
});
export type AffindaContact = z.infer<typeof affindaContactSchema>;

const affindaEducationEntrySchema = z.object({
  institution: z.string().nullish(),
  qualification: z.string().nullish(),
  fieldsOfStudy: z.array(z.string()).nullish(),
  dateRange: affindaDateRangeSchema.nullish(),
});
export type AffindaEducationEntry = z.infer<typeof affindaEducationEntrySchema>;

const affindaWorkExperienceEntrySchema = z.object({
  organization: z.string().nullish(),
  jobTitle: z.string().nullish(),
  description: z.string().nullish(),
  dateRange: affindaDateRangeSchema.nullish(),
});
export type AffindaWorkExperienceEntry = z.infer<
  typeof affindaWorkExperienceEntrySchema
>;

const affindaSkillSchema = z.object({
  // Canonical/normalized skill name (e.g. "Amazon Web Services"). `text`
  // (the as-written surface form, e.g. "AWS") also exists on the real
  // response but isn't consumed here.
  name: z.string().nullish(),
});
export type AffindaSkill = z.infer<typeof affindaSkillSchema>;

const affindaCertificationSchema = z.object({
  name: z.string().nullish(),
  issuer: z.string().nullish(),
  // Same {date, precision} shape as AffindaDatePoint — e.g.
  // {"date": "2022-01-01", "precision": "year"} means only the year is known.
  date: affindaDatePointSchema.nullish(),
});
export type AffindaCertification = z.infer<typeof affindaCertificationSchema>;

const affindaLanguageEntrySchema = z.object({
  name: z.string().nullish(),
});
export type AffindaLanguageEntry = z.infer<typeof affindaLanguageEntrySchema>;

const affindaEmploymentMetricsSchema = z.object({
  totalExperienceMonths: z.number().nullish(),
});
export type AffindaEmploymentMetrics = z.infer<
  typeof affindaEmploymentMetricsSchema
>;

const affindaResumeDataSchema = z.object({
  person: affindaPersonSchema.nullish(),
  contact: affindaContactSchema.nullish(),
  summary: z.string().nullish(),
  education: z.array(affindaEducationEntrySchema).nullish(),
  workExperience: z.array(affindaWorkExperienceEntrySchema).nullish(),
  skills: z.array(affindaSkillSchema).nullish(),
  certifications: z.array(affindaCertificationSchema).nullish(),
  languages: z.array(affindaLanguageEntrySchema).nullish(),
  employmentMetrics: affindaEmploymentMetricsSchema.nullish(),
});
export type AffindaResumeData = z.infer<typeof affindaResumeDataSchema>;

const affindaDocumentClassificationSchema = z.object({
  // Observed values: "resume" | "not_resume" | "uncertain". A syntactically
  // valid non-resume still returns HTTP 200 — the container docs explicitly
  // warn integrators to check this before trusting fields.
  label: z.string().nullish(),
  confidence: z.number().nullish(),
});
export type AffindaDocumentClassification = z.infer<
  typeof affindaDocumentClassificationSchema
>;

export const affindaParseResponseSchema = z.object({
  data: affindaResumeDataSchema.nullish(),
  meta: z
    .object({
      document: z
        .object({
          classification: affindaDocumentClassificationSchema.nullish(),
        })
        .nullish(),
    })
    .nullish(),
});
export type AffindaParseResponse = z.infer<typeof affindaParseResponseSchema>;

/**
 * Zod schemas for normalizeAffindaResumeData()'s output — our own domain shape
 * for a parsed resume, built from the raw Affinda schemas above. Every
 * field is an explicit `null` (never `undefined`, never the literal
 * strings "null"/"undefined") when Affinda had no value for it, so fields
 * here are `.nullable()` rather than `.nullish()`/`.optional()` — unlike
 * the Affinda response schemas above, this app controls every field's
 * presence, not an external process.
 *
 * TypeScript types are inferred from these schemas (see the exported
 * `type` aliases below) rather than hand-maintained as separate
 * interfaces, so the two can never drift apart.
 */

export const normalizedEducationEntrySchema = z.object({
  organization: z.string().nullable(),
  degree: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  isCurrent: z.boolean(),
});
export type NormalizedEducationEntry = z.infer<
  typeof normalizedEducationEntrySchema
>;

export const normalizedWorkExperienceEntrySchema = z.object({
  organization: z.string().nullable(),
  jobTitle: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  isCurrent: z.boolean(),
});
export type NormalizedWorkExperienceEntry = z.infer<
  typeof normalizedWorkExperienceEntrySchema
>;

// `precision` ("year" | "month" | "day") is preserved as-is so consumers
// know which parts of `date` are real — "2022-01-01" with precision "year"
// means 2022, not January 1st.
export const normalizedCertificationDateSchema = z.object({
  date: z.string(),
  precision: z.string().nullable(),
});
export type NormalizedCertificationDate = z.infer<
  typeof normalizedCertificationDateSchema
>;

export const normalizedCertificationEntrySchema = z.object({
  date: normalizedCertificationDateSchema.nullable(),
  issuer: z.string().nullable(),
  name: z.string(),
});
export type NormalizedCertificationEntry = z.infer<
  typeof normalizedCertificationEntrySchema
>;

// The complete normalized resume — combines every individual section above
// with the flat candidate-identity/contact/address fields. This is the
// schema normalizeAffindaResumeData() parses its built object through, so a
// field that drifts from this shape fails loudly instead of silently
// propagating into contact/job-application persistence.
export const normalizedResumeDataSchema = z.object({
  firstName: z.string().nullable(),
  middleName: z.string().nullable(),
  lastName: z.string().nullable(),
  email: z.email().nullable(),
  phone: z.string().nullable(),
  alternatePhone: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  dob: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  postalCode: z.string().nullable(),
  yearsOfExperience: z.number().nullable(),
  summary: z.string().nullable(),
  currentEmployer: z.string().nullable(),
  skills: z.array(z.string()),
  languages: z.array(z.string()),
  websites: z.array(z.string()),
  certifications: z.array(normalizedCertificationEntrySchema),
  education: z.array(normalizedEducationEntrySchema),
  workExperience: z.array(normalizedWorkExperienceEntrySchema),
});
export type NormalizedResumeData = z.infer<typeof normalizedResumeDataSchema>;
