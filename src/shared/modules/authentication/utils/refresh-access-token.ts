import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Request, Response } from 'express';

import { TrustedOriginGuard } from '@/shared/modules/authentication/guard/trusted-origin.guard';
import { AuthService } from '@/shared/modules/authentication/service/authentication.service';
import { AuthSubjectEnum } from '@/shared/modules/authentication/type';
import {
  AUTH_COOKIE_NAMES,
  clearAuthCookies,
  getCookie,
  setAccessCookie,
} from '@/shared/utils';

// Called by a JWT auth guard whose strategy rejected the request. Refreshes
// only the session the request belongs to: the first subject, in the order
// of the strategy's cookie extractors, that has any auth cookie (access or
// refresh). If that refresh fails, the request fails; it never falls back to
// another subject's session, which may be a different account signed in on
// the same browser. On success the new access-token cookie is set on the
// response and on this request, so the guard can run its strategy again. A
// rejected refresh token (expired, revoked session, deactivated account) has
// its subject's cookies cleared.
//
// Returns false, leaving the guard's 401 in place, when the error is not a
// 401, the request uses an Authorization header (the strategy then never
// reads the cookie; a bearer client calls the refresh endpoint itself), or
// the session has no usable refresh cookie.
//
// A write (POST, PUT, PATCH, DELETE) must come from a trusted origin before
// it is refreshed; otherwise it fails with 403. The auth decorators run
// TrustedOriginGuard after the JWT guard as well; checking here first means
// a request that will be rejected is never issued a new access token.
//
// The guards are created in each controller's own module, where AuthService
// is not a provider, so it is looked up in the whole app (strict: false)
// rather than injected. Keep AuthService's imports free of module/controller
// files (import services by file, not through module index files): the
// controllers import these guards, and a path back to them is a circular
// import.
export async function refreshAccessTokenFromCookie(
  moduleRef: ModuleRef,
  context: ExecutionContext,
  subjects: AuthSubjectEnum[],
  error: unknown,
): Promise<boolean> {
  const request = context.switchToHttp().getRequest<Request>();
  const response = context.switchToHttp().getResponse<Response>();

  if (
    !(error instanceof UnauthorizedException) ||
    request.headers.authorization !== undefined
  ) {
    return false;
  }

  const hasCookie = (name: string) => {
    const value = getCookie(request, name);
    return value !== undefined && value !== '';
  };
  const subject = subjects.find(
    (candidate) =>
      hasCookie(AUTH_COOKIE_NAMES[candidate].access) ||
      hasCookie(AUTH_COOKIE_NAMES[candidate].refresh),
  );

  if (subject === undefined) {
    return false;
  }

  const refreshToken = getCookie(request, AUTH_COOKIE_NAMES[subject].refresh);

  if (refreshToken === undefined || refreshToken === '') {
    return false;
  }

  // Only once a refresh is about to happen: a request without a refresh
  // cookie keeps its 401.
  new TrustedOriginGuard().canActivate(context);

  try {
    const { accessToken } = await moduleRef
      .get(AuthService, { strict: false })
      .refreshAccessToken(subject, refreshToken);

    setAccessCookie(response, subject, accessToken);
    (request.cookies as Record<string, string>)[
      AUTH_COOKIE_NAMES[subject].access
    ] = accessToken;

    return true;
  } catch (refreshError) {
    if (!(refreshError instanceof UnauthorizedException)) {
      throw refreshError;
    }
    clearAuthCookies(response, subject);

    return false;
  }
}
