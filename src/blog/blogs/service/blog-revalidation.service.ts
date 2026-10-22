import { Injectable, Logger } from '@nestjs/common';

import { env } from '@/env';

const REVALIDATE_PATH = '/api/revalidate/blogs';
const REVALIDATE_TIMEOUT_MS = 5000;

// Tells the web portal to drop its cached blog list and blog detail pages.
// Calls are fire-and-forget: a slow, failing or unconfigured portal never
// affects the blog write that triggered them.
@Injectable()
export class BlogRevalidationService {
  private readonly logger = new Logger(BlogRevalidationService.name);
  private readonly endpoint: string | null;

  constructor() {
    this.endpoint =
      env.WEB_PORTAL_API_BASE_URL && env.WEB_PORTAL_API_ACCESS_KEY
        ? new URL(REVALIDATE_PATH, env.WEB_PORTAL_API_BASE_URL).toString()
        : null;

    if (!this.endpoint) {
      this.logger.warn(
        'WEB_PORTAL_API_BASE_URL or WEB_PORTAL_API_ACCESS_KEY is not set; ' +
          'blog revalidation is disabled',
      );
    }
  }

  // One request with all the slugs; the portal decides what to refresh.
  revalidate(...slugs: string[]): void {
    if (!this.endpoint) {
      return;
    }

    void this.send(this.endpoint, slugs);
  }

  // ====== Helper functions ======

  // Never rejects; failures are only logged. The access key is never logged.
  private async send(endpoint: string, slugs: string[]) {
    const target = slugs.join(',');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': env.WEB_PORTAL_API_ACCESS_KEY!,
        },
        body: JSON.stringify({ slugs }),
        signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.warn(
          `Blog revalidation failed: POST ${endpoint} slugs=${target} status=${response.status}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Blog revalidation failed: POST ${endpoint} slugs=${target} error=${(error as Error).message}`,
      );
    }
  }
}
