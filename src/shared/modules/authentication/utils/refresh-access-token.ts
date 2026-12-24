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

// Called by a JWT auth guard whose strategy rejected the request. Tries each
// subject's refresh-token cookie in order; the first that refreshes sets the
// new access-token cookie on the response and on this request, so the guard
// can run its strategy again. A refresh token that is rejected (expired,
// revoked session, deactivated account) has its subject's cookies cleared.
//
// Returns false, leaving the guard's 401 in place, when the error is not a
// 401, the request uses an Authorization header (the strategy then never
// reads the cookie; a bearer client calls the refresh endpoint itself), or
// no refresh cookie works.
//
// A write (POST, PUT, PATCH, DELETE) must come from a trusted origin before
// it is refreshed, the same check TrustedOriginGuard applies on ContactAuth()
// routes; otherwise it fails with 403. Staff and employer routes have no
// origin check of their own, so without this a cross-site request could ride
// the refresh cookie after the access token has expired.
//
// `subjects` must follow the order of the strategy's cookie extractors, so
// the refreshed cookie is the one the strategy reads.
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

  const cookies = request.cookies as Record<string, string>;

  for (const [index, subject] of subjects.entries()) {
    const refreshToken = getCookie(request, AUTH_COOKIE_NAMES[subject].refresh);

    if (refreshToken === undefined || refreshToken === '') {
      continue;
    }

    // Only once a refresh is about to happen: a request without a refresh
    // cookie keeps its 401.
    new TrustedOriginGuard().canActivate(context);

    try {
      const { accessToken } = await moduleRef
        .get(AuthService, { strict: false })
        .refreshAccessToken(subject, refreshToken);

      setAccessCookie(response, subject, accessToken);

      // The strategy reads earlier subjects' access cookies first; they
      // failed, so drop them for this request.
      subjects
        .slice(0, index)
        .forEach(
          (earlier) => delete cookies[AUTH_COOKIE_NAMES[earlier].access],
        );
      cookies[AUTH_COOKIE_NAMES[subject].access] = accessToken;

      return true;
    } catch (refreshError) {
      if (!(refreshError instanceof UnauthorizedException)) {
        throw refreshError;
      }
      clearAuthCookies(response, subject);
    }
  }

  return false;
}
