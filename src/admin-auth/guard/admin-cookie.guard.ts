import { Injectable } from '@nestjs/common';
import { Request } from 'express';

import { ADMIN_AUTH_COOKIE_NAME } from '@/admin-auth/types';
import { AdminGuard } from './admin.guard';

// Same as AdminGuard (JWT verification + DB admin checks), but reads the
// token from the admin auth cookie instead of the Authorization header.
@Injectable()
export class AdminCookieGuard extends AdminGuard {
  protected override extractToken(request: Request): string | undefined {
    const cookies = request.headers.cookie?.split(';') ?? [];

    for (const cookie of cookies) {
      const separatorIndex = cookie.indexOf('=');

      if (separatorIndex === -1) continue;

      const name = cookie.slice(0, separatorIndex).trim();

      if (name !== ADMIN_AUTH_COOKIE_NAME) continue;

      const value = cookie.slice(separatorIndex + 1).trim();

      try {
        return decodeURIComponent(value) || undefined;
      } catch {
        return undefined;
      }
    }

    return undefined;
  }
}
