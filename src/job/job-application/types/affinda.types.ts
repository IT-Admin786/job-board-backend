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
 */

export interface AffindaName {
  given?: string | null;
  middle?: string | null;
  family?: string | null;
}

export interface AffindaLocation {
  raw?: string | null;
  formatted?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  countryCode?: string | null;
  // Only present for text-extracted resumes with an unambiguous postal
  // code — the parser omits it rather than guess (e.g. on noisy OCR text).
  postalCode?: string | null;
}

export interface AffindaPerson {
  name?: AffindaName | null;
  // NOT a plain string, despite how it reads — verified against the real
  // container: {"date": "1990-01-15", "precision": "day"}, same shape as
  // AffindaDatePoint used elsewhere for date ranges.
  dateOfBirth?: AffindaDatePoint | null;
  location?: AffindaLocation | null;
}

export interface AffindaPhoneNumber {
  raw?: string | null;
  // Fully-formatted, complete number including country code (e.g.
  // "+91 98765 43210") — always prefer this over `raw` when normalizing so
  // the complete number is preserved (see ResumeNormalizerService).
  formatted?: string | null;
  nationalNumber?: string | null;
  countryCode?: string | null;
  callingCode?: number | null;
}

export interface AffindaWebsite {
  url?: string | null;
  domain?: string | null;
  // The parser tags recognized sites explicitly (observed value:
  // "linkedin") — no need to pattern-match the URL ourselves.
  type?: string | null;
}

export interface AffindaContact {
  emails?: string[] | null;
  phoneNumbers?: AffindaPhoneNumber[] | null;
  websites?: AffindaWebsite[] | null;
}

export interface AffindaDatePoint {
  date?: string | null;
  precision?: string | null;
  current?: boolean | null;
}

export interface AffindaDateRange {
  start?: AffindaDatePoint | null;
  end?: AffindaDatePoint | null;
  durationMonths?: number | null;
}

export interface AffindaEducationEntry {
  institution?: string | null;
  qualification?: string | null;
  fieldsOfStudy?: string[] | null;
  dateRange?: AffindaDateRange | null;
}

export interface AffindaWorkExperienceEntry {
  organization?: string | null;
  jobTitle?: string | null;
  description?: string | null;
  dateRange?: AffindaDateRange | null;
}

export interface AffindaSkill {
  // Canonical/normalized skill name (e.g. "Amazon Web Services"). `text`
  // (the as-written surface form, e.g. "AWS") also exists on the real
  // response but isn't consumed here.
  name?: string | null;
}

export interface AffindaCertification {
  name?: string | null;
}

export interface AffindaLanguageEntry {
  name?: string | null;
}

export interface AffindaEmploymentMetrics {
  totalExperienceMonths?: number | null;
}

export interface AffindaResumeData {
  person?: AffindaPerson | null;
  contact?: AffindaContact | null;
  summary?: string | null;
  education?: AffindaEducationEntry[] | null;
  workExperience?: AffindaWorkExperienceEntry[] | null;
  skills?: AffindaSkill[] | null;
  certifications?: AffindaCertification[] | null;
  languages?: AffindaLanguageEntry[] | null;
  employmentMetrics?: AffindaEmploymentMetrics | null;
}

export interface AffindaDocumentClassification {
  // Observed values: "resume" | "not_resume" | "uncertain". A syntactically
  // valid non-resume still returns HTTP 200 — the container docs explicitly
  // warn integrators to check this before trusting fields.
  label?: string | null;
  confidence?: number | null;
}

export interface AffindaParseResponse {
  data?: AffindaResumeData | null;
  meta?: {
    document?: {
      classification?: AffindaDocumentClassification | null;
    } | null;
  } | null;
}

/** The container's flat error envelope: {"error": string, "code": string}. */
export interface AffindaErrorResponse {
  error?: string | null;
  code?: string | null;
  retryAfterSeconds?: number | null;
}

/** Internal diagnostic classification for a failed parse — see AffindaParseError. */
export type AffindaParseErrorReason =
  | 'not_a_resume'
  | 'client_error'
  | 'server_error'
  | 'timeout'
  | 'network_error'
  | 'malformed_response';
