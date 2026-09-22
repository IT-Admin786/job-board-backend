import { Injectable, Logger } from '@nestjs/common';

import { env } from '@/env';
import {
  affindaParseResponseSchema,
  AffindaResumeData,
} from '@/job/job-application/schemas';
import {
  AffindaErrorResponse,
  AffindaParseErrorReason,
} from '@/job/job-application/types';

/**
 * Thrown by AffindaResumeParserService.parse(). Deliberately carries only a
 * safe, generic `message` — never the raw parser response body or file
 * contents — so callers can log/return it without a sanitization step.
 * `reason` is the internal diagnostic code (kept distinct from `message` so
 * a caller can persist/log which failure mode occurred without exposing
 * upstream details — see ResumeService.parseAndPersist).
 */
export class AffindaParseError extends Error {
  constructor(
    public readonly reason: AffindaParseErrorReason,
    message: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'AffindaParseError';
  }
}

interface RequestDiagnostics {
  parserUrl: string;
  endpoint: string;
  filename: string;
  fileSize: number;
}

/**
 * Client for the self-hosted Affinda Resume Parser Docker container —
 * NEVER the Affinda cloud API. Licensing (AFFINDA_LICENSE_TOKEN) belongs to
 * the container at startup; this service never sends an Authorization
 * header or any credential to it.
 *
 * Endpoint/behavior verified against a real running container
 * (`docker run -p 8080:8080 affinda/resume-parser:latest`) and its own
 * served documentation at GET /docs/API.html:
 *   - POST /v1/parse, multipart field "file", no auth.
 *   - Success: HTTP 200, body {data, meta} (schema-v1).
 *   - meta.document.classification.label can be "not_resume" even on a
 *     200 — the docs explicitly warn integrators to check this before
 *     trusting the extracted fields, so we treat it as a parse failure.
 *   - Errors use a flat {"error": string, "code": string} envelope:
 *     415 unsupported_format, 422 unparseable_document /
 *     password_protected_document / missing_file_part,
 *     413 payload_too_large, 504 deadline. A 401/403 here indicates a
 *     parser/container/license misconfiguration, not a caller auth
 *     problem, since this client never authenticates to the parser.
 *
 * This class owns exactly one responsibility: send a resume to the parser
 * and return its typed response. It does not validate files, store
 * anything, or touch the database.
 */
@Injectable()
export class AffindaResumeParserService {
  private readonly logger = new Logger(AffindaResumeParserService.name);

  async parse(buffer: Buffer, fileName: string): Promise<AffindaResumeData> {
    const startedAt = Date.now();
    const endpoint = `${env.AFFINDA_RESUME_PARSER_URL}/v1/parse`;

    // Structured, safe diagnostics only — never resume contents, candidate
    // data, the parser's raw response body, or any credential.
    const diagnostics: RequestDiagnostics = {
      parserUrl: env.AFFINDA_RESUME_PARSER_URL,
      endpoint,
      filename: fileName,
      fileSize: buffer.length,
    };

    let response: Response;
    try {
      response = await this.request(buffer, fileName, endpoint);
    } catch (error) {
      const reason =
        error instanceof AffindaParseError ? error.reason : 'network_error';
      this.logger.warn({
        ...diagnostics,
        durationMs: Date.now() - startedAt,
        reason,
      });
      throw error;
    }

    const durationMs = Date.now() - startedAt;
    const body = await this.readBody(response);

    if (!response.ok) {
      const error = this.toError(response.status, body);
      this.logger.warn({
        ...diagnostics,
        statusCode: response.status,
        responseContentType: response.headers.get('content-type'),
        durationMs,
        reason: error.reason,
        code: (body as AffindaErrorResponse | null)?.code ?? undefined,
      });
      throw error;
    }

    const result = affindaParseResponseSchema.safeParse(body);
    const baseLog = {
      ...diagnostics,
      statusCode: response.status,
      responseContentType: response.headers.get('content-type'),
      durationMs,
    };

    if (!result.success || !result.data.data) {
      this.logger.warn({ ...baseLog, reason: 'malformed_response' });
      throw new AffindaParseError(
        'malformed_response',
        'The resume parser returned an unexpected response.',
      );
    }

    const parsed = result.data;

    if (parsed.meta?.document?.classification?.label === 'not_resume') {
      this.logger.warn({ ...baseLog, reason: 'not_a_resume' });
      throw new AffindaParseError(
        'not_a_resume',
        'The uploaded file does not appear to be a resume.',
      );
    }

    this.logger.log(baseLog);

    // parsed.data is already guaranteed non-null above and is structurally
    // identical to AffindaResumeData — this cast exists only because
    // TypeScript's structural comparison bails ("unrelated types") on two
    // independently-inferred instances of a Zod schema this deeply nested.
    return parsed.data as AffindaResumeData;
  }

  private async request(
    buffer: Buffer,
    fileName: string,
    endpoint: string,
  ): Promise<Response> {
    const form = new FormData();
    // Buffer's underlying ArrayBufferLike can be a SharedArrayBuffer, which
    // BlobPart doesn't accept — copy into a plain-ArrayBuffer-backed
    // Uint8Array first.
    form.append('file', new Blob([new Uint8Array(buffer)]), fileName);

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      env.AFFINDA_RESUME_PARSER_TIMEOUT_MS,
    );

    try {
      // No Authorization header: licensing is enforced by the container
      // itself (AFFINDA_LICENSE_TOKEN), never by this API.
      return await fetch(endpoint, {
        method: 'POST',
        body: form,
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AffindaParseError('timeout', 'Resume parsing timed out.');
      }

      throw new AffindaParseError(
        'network_error',
        'Could not reach the resume parsing service.',
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  private async readBody(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  private toError(statusCode: number, body: unknown): AffindaParseError {
    // Never surface body.error verbatim to callers: it's upstream content,
    // same as any other response detail — only the short `code` token (an
    // enum-like value, not free text) is safe to log, and even that never
    // reaches the client.
    const code = (body as AffindaErrorResponse | null)?.code ?? undefined;

    if (statusCode === 401 || statusCode === 403) {
      // Never a caller auth problem: this client sends no credentials to
      // the parser at all. A 401/403 here means the container/license/
      // reverse-proxy in front of it is misconfigured.
      this.logger.error(
        `Resume parser rejected the request with status=${statusCode}${code ? ` code=${code}` : ''} — this indicates a parser container/license/configuration issue, not a caller authentication problem.`,
      );
      return new AffindaParseError(
        'server_error',
        'The resume parsing service is currently unavailable.',
        statusCode,
      );
    }

    if (statusCode === 504) {
      return new AffindaParseError(
        'timeout',
        'Resume parsing timed out.',
        statusCode,
      );
    }

    if (statusCode === 429) {
      return new AffindaParseError(
        'client_error',
        'Resume parsing is temporarily rate-limited. Please try again shortly.',
        statusCode,
      );
    }

    if (statusCode >= 400 && statusCode < 500) {
      return new AffindaParseError(
        'client_error',
        'The resume could not be parsed.',
        statusCode,
      );
    }

    return new AffindaParseError(
      'server_error',
      'The resume parsing service is currently unavailable.',
      statusCode,
    );
  }
}
