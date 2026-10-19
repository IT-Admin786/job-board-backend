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
      env.WEB_PORTAL_URL && env.WEB_PORTAL_REVALIDATE_SECRET
        ? new URL(REVALIDATE_PATH, env.WEB_PORTAL_URL).toString()
        : null;

    if (!this.endpoint) {
      this.logger.warn(
        'WEB_PORTAL_URL or WEB_PORTAL_REVALIDATE_SECRET is not set; ' +
          'blog revalidation is disabled',
      );
    }
  }

  // One request per unique slug. The portal always refreshes the list, so
  // with no usable slug a single list-only request (no slug) is sent.
  revalidate(...slugs: string[]): void {
    if (!this.endpoint) {
      return;
    }

    const uniqueSlugs = new Set(
      slugs
        .filter((slug) => typeof slug === 'string')
        .map((slug) => slug.trim())
        .filter(Boolean),
    );

    if (uniqueSlugs.size === 0) {
      void this.send(this.endpoint);
      return;
    }

    for (const slug of uniqueSlugs) {
      void this.send(this.endpoint, slug);
    }
  }

  // ====== Helper functions ======

  // Never rejects; failures are only logged. The secret is never logged.
  private async send(endpoint: string, slug?: string) {
    const target = slug ?? '(list only)';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-revalidate-secret': env.WEB_PORTAL_REVALIDATE_SECRET!,
        },
        body: JSON.stringify(slug ? { slug } : {}),
        signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.warn(
          `Blog revalidation failed: POST ${endpoint} slug=${target} status=${response.status}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Blog revalidation failed: POST ${endpoint} slug=${target} error=${(error as Error).message}`,
      );
    }
  }
}
