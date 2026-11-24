import {
  applyDecorators,
  CanActivate,
  Type,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';

import { env } from '@/env';
import { createOauthCallbackExceptionFilter } from '@/shared/modules/authentication/filter';
import {
  EmployerGoogleAuthGuard,
  EmployerLinkedinAuthGuard,
  GoogleAuthGuard,
  LinkedinAuthGuard,
} from '@/shared/modules/authentication/guard';

// Everything an OAuth provider callback route needs: the provider's guard
// (exchanges the code and puts the OauthProfile on request.user), a filter
// that sends any failure - including the user cancelling on the provider's
// page - back to `redirectUrl` with ?error=, and hiding it from Swagger.
function OauthCallback(
  guard: Type<CanActivate>,
  redirectUrl: string | undefined,
) {
  return applyDecorators(
    UseGuards(guard),
    UseFilters(createOauthCallbackExceptionFilter(redirectUrl)),
    ApiExcludeEndpoint(),
  );
}

// @Get('google/callback')
// @GoogleOauthCallback()
export const GoogleOauthCallback = () =>
  OauthCallback(GoogleAuthGuard, env.GOOGLE_SUCCESS_REDIRECT_URL);

export const LinkedinOauthCallback = () =>
  OauthCallback(LinkedinAuthGuard, env.LINKEDIN_SUCCESS_REDIRECT_URL);

export const EmployerGoogleOauthCallback = () =>
  OauthCallback(
    EmployerGoogleAuthGuard,
    env.EMPLOYER_GOOGLE_SUCCESS_REDIRECT_URL,
  );

export const EmployerLinkedinOauthCallback = () =>
  OauthCallback(
    EmployerLinkedinAuthGuard,
    env.EMPLOYER_LINKEDIN_SUCCESS_REDIRECT_URL,
  );
