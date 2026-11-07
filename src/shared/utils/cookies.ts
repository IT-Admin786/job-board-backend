import type { CookieOptions, Request, Response } from 'express';

import { env } from '@/env';
import { COOKIES } from '@/shared/constants';
import {
  AuthSubjectEnum,
  AuthTokens,
} from '@/shared/modules/authentication/type';

const AUTH_COOKIE_NAMES = {
  [AuthSubjectEnum.STAFF]: {
    access: COOKIES.STAFF_ACCESS_TOKEN_COOKIE,
    refresh: COOKIES.STAFF_REFRESH_TOKEN_COOKIE,
  },
  [AuthSubjectEnum.CONTACT]: {
    access: COOKIES.CONTACT_ACCESS_TOKEN_COOKIE,
    refresh: COOKIES.CONTACT_REFRESH_TOKEN_COOKIE,
  },
  [AuthSubjectEnum.EMPLOYER]: {
    access: COOKIES.EMPLOYER_ACCESS_TOKEN_COOKIE,
    refresh: COOKIES.EMPLOYER_REFRESH_TOKEN_COOKIE,
  },
};

export const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  domain: env.COOKIE_DOMAIN,
};

export function setCookie(
  response: Response,
  cookieName: COOKIES,
  cookieValue: string,
  options?: CookieOptions,
) {
  response.cookie(cookieName, cookieValue, {
    ...baseCookieOptions,
    ...options,
  });
}

export function getCookie(request: Request, name: string) {
  const cookies = request.cookies as Record<string, string> | undefined;
  return cookies?.[name];
}

export function clearCookie(
  response: Response,
  cookieName: COOKIES,
  options?: CookieOptions,
) {
  response.clearCookie(cookieName, { ...baseCookieOptions, ...options });
}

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
  const names = AUTH_COOKIE_NAMES[subject];

  setCookie(response, names.access, tokens.accessToken, {
    path: '/',
    maxAge: env.JWT_ACCESS_EXPIRES_IN * 1000,
  });
  setCookie(response, names.refresh, tokens.refreshToken, {
    path: refreshCookiePath(subject),
    maxAge: env.JWT_REFRESH_EXPIRES_IN * 1000,
  });
}

export function clearAuthCookies(response: Response, subject: AuthSubjectEnum) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearCookie(response, names.access, { ...baseCookieOptions, path: '/' });
  clearCookie(response, names.refresh, {
    ...baseCookieOptions,
    path: refreshCookiePath(subject),
  });
}

// passport-jwt extractor for an access token stored in a cookie.
export function fromCookie(name: string) {
  return (request: Request): string | null => getCookie(request, name) || null;
}
