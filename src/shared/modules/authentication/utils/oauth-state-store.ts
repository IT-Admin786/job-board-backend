import { randomBytes, timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import type { Metadata } from 'passport-oauth2';

import { COOKIES } from '@/shared/constants';
import { baseCookieOptions, setCookie } from '@/shared/utils';

const STATE_COOKIE_MAX_AGE = 10 * 60 * 1000; // 10 minutes

// passport-oauth2's built-in `state: true` store needs express-session,
// which this app doesn't use. This keeps the OAuth `state` (login-CSRF
// protection) in a short-lived httpOnly cookie instead: set on
// GET auth/contact/{provider}, checked and cleared on its callback.
//
// passport-oauth2 dispatches on argument count, so keep these signatures
// at exactly 3 parameters (the StateStore typings only model the overloads,
// hence the cast in each strategy).
export class OauthStateStore {
  // cookiePath must cover both the start route and its callback, e.g.
  // /api/v1/auth/contact/google.
  constructor(
    private readonly cookieName: COOKIES,
    private readonly cookiePath: string,
  ) {}

  store(
    req: Request,
    _meta: Metadata,
    callback: (err: Error | null, state: string) => void,
  ): void {
    const state = randomBytes(32).toString('base64url');

    // Must be sent on the provider's top-level redirect back to the callback, so
    // `lax` (not `none`/`strict`) in every environment.
    if (req.res) {
      setCookie(req.res, this.cookieName, state, {
        sameSite: 'lax',
        path: this.cookiePath,
        maxAge: STATE_COOKIE_MAX_AGE,
      });
    }

    callback(null, state);
  }

  verify(
    req: Request,
    state: string,
    callback: (err: Error | null, ok: boolean, state?: unknown) => void,
  ): void {
    const cookies = req.cookies as Record<string, string> | undefined;
    const expected = cookies?.[this.cookieName];

    req.res?.clearCookie(this.cookieName, {
      ...baseCookieOptions,
      sameSite: 'lax',
      path: this.cookiePath,
    });

    const ok =
      !!expected &&
      typeof state === 'string' &&
      expected.length === state.length &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(state));

    callback(null, ok, state);
  }
}
