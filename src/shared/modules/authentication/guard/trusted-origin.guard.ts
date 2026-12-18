import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';

import { env } from '@/env';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Same test the contact JWT strategy uses (fromAuthHeaderAsBearerToken):
// with a bearer token the cookie is never read.
const BEARER_TOKEN = /^bearer\s+\S+/i;

// CSRF protection for cookie-authenticated writes, used by ContactAuth()
// after the JWT guard. In production the auth cookies are SameSite=None, so a
// browser also sends them on a cross-site request, a plain HTML form post
// included. A write authenticated by the cookie must come from an origin in
// ALLOWED_ORIGINS: the Origin header, or the Referer's origin when a browser
// leaves Origin out. Neither, or one that doesn't parse, is rejected.
// Origins are compared whole (scheme, host and port) after URL
// normalization, never by substring. A bearer-token request skips the check:
// another site can't make a browser send an Authorization header.
@Injectable()
export class TrustedOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();

    if (
      SAFE_METHODS.has(request.method.toUpperCase()) ||
      BEARER_TOKEN.test(request.headers.authorization ?? '')
    ) {
      return true;
    }

    const origin = this.requestOrigin(request);

    if (origin === null || !this.trustedOrigins().has(origin)) {
      throw new ForbiddenException('Request origin is not allowed');
    }

    return true;
  }

  // ====== Helper functions ======

  requestOrigin(request: Request) {
    const { origin, referer } = request.headers;

    return origin !== undefined
      ? this.normalizeOrigin(origin)
      : referer !== undefined
        ? this.normalizeOrigin(referer)
        : null;
  }

  trustedOrigins() {
    const origins = new Set<string>();

    for (const origin of env.ALLOWED_ORIGINS ?? []) {
      const normalized = this.normalizeOrigin(origin);
      if (normalized !== null) {
        origins.add(normalized);
      }
    }

    return origins;
  }

  // scheme://host[:port], default port dropped, host lower-cased. Only http
  // and https; anything else, including the opaque "null" origin, is null.
  normalizeOrigin(value: string) {
    try {
      const url = new URL(value);

      return url.protocol === 'http:' || url.protocol === 'https:'
        ? url.origin
        : null;
    } catch {
      return null;
    }
  }
}
