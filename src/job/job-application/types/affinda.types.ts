/**
 * Plain TypeScript types related to the self-hosted Affinda Resume Parser
 * that are NOT part of its response body shape — that part (the {data,
 * meta} envelope and every nested object) is modeled as Zod schemas in
 * @/job/job-application/schemas (job-schema.ts) since it's runtime-
 * validated, external, untrusted data — see AffindaResumeParserService.
 */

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
