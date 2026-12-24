import type { CookieOptions, Request, Response } from 'express';

import { env } from '@/env';
import { AUTH_ROUTE_PREFIX, COOKIES } from '@/shared/constants';
import {
  AuthSubjectEnum,
  AuthTokens,
} from '@/shared/modules/authentication/type';

export const AUTH_COOKIE_NAMES = {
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

const AUTH_ROUTE_PREFIXES = {
  [AuthSubjectEnum.STAFF]: AUTH_ROUTE_PREFIX.STAFF,
  [AuthSubjectEnum.CONTACT]: AUTH_ROUTE_PREFIX.CONTACT,
  [AuthSubjectEnum.EMPLOYER]: AUTH_ROUTE_PREFIX.EMPLOYER,
};

// The refresh cookie is sent on every route (path /), not only to the auth
// controller: the JWT auth guards use it to issue a new access token when the
// access token has expired (see refreshingJwtAuthGuard).
const REFRESH_COOKIE_PATH = '/';

// Paths refresh cookies were scoped to before they moved to /. A cookie is
// only removed when name, domain and path all match, so each must be expired
// at its own path:
// - /api/{version}/{auth controller prefix}, used until the guards started
//   refreshing access tokens.
// - /api/{version}/auth/{subject}, which for staff did not match the
//   controller (admin/auth/staff).
function legacyRefreshCookiePaths(subject: AuthSubjectEnum) {
  return [
    ...new Set([
      `/api/${env.API_VERSION}/${AUTH_ROUTE_PREFIXES[subject]}`,
      `/api/${env.API_VERSION}/auth/${subject}`,
    ]),
  ];
}

// Expires auth cookies left over from earlier cookie settings:
// - Host-only cookies (no Domain attribute), set before COOKIE_DOMAIN was
//   introduced. The browser sends them alongside the current domain-scoped
//   ones and cookie-parser keeps the first (oldest) value, so a stale token
//   shadows the fresh one. `domain: undefined` omits the attribute.
// - Refresh cookies at the legacy paths, both host-only and domain-scoped.
//   Left in place, the browser would send the legacy cookie before the one
//   at / (longer paths first) to the auth controller.
function clearLegacyAuthCookies(response: Response, subject: AuthSubjectEnum) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearCookie(response, names.access, { path: '/', domain: undefined });
  clearCookie(response, names.refresh, {
    path: REFRESH_COOKIE_PATH,
    domain: undefined,
  });

  for (const path of legacyRefreshCookiePaths(subject)) {
    clearCookie(response, names.refresh, { path, domain: undefined });
    clearCookie(response, names.refresh, { path });
  }
}

// Sets only the access-token cookie (e.g. after a staff refresh, which does
// not rotate the refresh token). Also expires a host-only leftover of the
// same cookie so it cannot shadow the new one.
export function setAccessCookie(
  response: Response,
  subject: AuthSubjectEnum,
  accessToken: string,
) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearCookie(response, names.access, { path: '/', domain: undefined });
  setCookie(response, names.access, accessToken, {
    path: '/',
    maxAge: env.JWT_ACCESS_EXPIRES_IN * 1000,
  });
}

export function setAuthCookies(
  response: Response,
  subject: AuthSubjectEnum,
  tokens: AuthTokens,
) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearLegacyAuthCookies(response, subject);

  setCookie(response, names.access, tokens.accessToken, {
    path: '/',
    maxAge: env.JWT_ACCESS_EXPIRES_IN * 1000,
  });
  setCookie(response, names.refresh, tokens.refreshToken, {
    path: REFRESH_COOKIE_PATH,
    maxAge: env.JWT_REFRESH_EXPIRES_IN * 1000,
  });
}

// Clears only the access-token cookie (domain-scoped and host-only variants),
// leaving the refresh cookie so an expired session can still be refreshed.
export function clearAccessCookie(
  response: Response,
  subject: AuthSubjectEnum,
) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearCookie(response, names.access, { path: '/', domain: undefined });
  clearCookie(response, names.access, { path: '/' });
}

export function clearAuthCookies(response: Response, subject: AuthSubjectEnum) {
  const names = AUTH_COOKIE_NAMES[subject];

  clearLegacyAuthCookies(response, subject);

  clearCookie(response, names.access, { ...baseCookieOptions, path: '/' });
  clearCookie(response, names.refresh, {
    ...baseCookieOptions,
    path: REFRESH_COOKIE_PATH,
  });
}

// passport-jwt extractor for an access token stored in a cookie.
export function fromCookie(name: string) {
  return (request: Request): string | null => getCookie(request, name) ?? null;
}
