import type { CookieOptions, Request, Response } from 'express';

import { env } from '@/env';
import {
  CONTACT_ACCESS_TOKEN_COOKIE,
  CONTACT_REFRESH_TOKEN_COOKIE,
  STAFF_ACCESS_TOKEN_COOKIE,
  STAFF_REFRESH_TOKEN_COOKIE,
} from '@/shared/modules/authentication/constants';
import {
  AuthSubjectEnum,
  AuthTokens,
} from '@/shared/modules/authentication/type';

const COOKIE_NAMES = {
  [AuthSubjectEnum.STAFF]: {
    access: STAFF_ACCESS_TOKEN_COOKIE,
    refresh: STAFF_REFRESH_TOKEN_COOKIE,
  },
  [AuthSubjectEnum.CONTACT]: {
    access: CONTACT_ACCESS_TOKEN_COOKIE,
    refresh: CONTACT_REFRESH_TOKEN_COOKIE,
  },
};

export const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
};

// The refresh token is only ever needed by POST auth/{subject}/refresh and
// /logout, so scope its cookie to that prefix — it is never sent anywhere
// else.
function refreshCookiePath(subject: AuthSubjectEnum) {
  return `/api/${env.API_VERSION}/auth/${subject}`;
}

export function setAuthCookies(
  response: Response,
  subject: AuthSubjectEnum,
  tokens: AuthTokens,
) {
  const names = COOKIE_NAMES[subject];

  response.cookie(names.access, tokens.accessToken, {
    ...baseCookieOptions,
    path: '/',
    maxAge: env.JWT_ACCESS_EXPIRES_IN * 1000,
  });
  response.cookie(names.refresh, tokens.refreshToken, {
    ...baseCookieOptions,
    path: refreshCookiePath(subject),
    maxAge: env.JWT_REFRESH_EXPIRES_IN * 1000,
  });
}

export function clearAuthCookies(response: Response, subject: AuthSubjectEnum) {
  const names = COOKIE_NAMES[subject];

  response.clearCookie(names.access, { ...baseCookieOptions, path: '/' });
  response.clearCookie(names.refresh, {
    ...baseCookieOptions,
    path: refreshCookiePath(subject),
  });
}

export function getCookie(request: Request, name: string) {
  const cookies = request.cookies as Record<string, string> | undefined;
  return cookies?.[name];
}

// passport-jwt extractor for an access token stored in a cookie.
export function fromCookie(name: string) {
  return (request: Request): string | null => getCookie(request, name) || null;
}
