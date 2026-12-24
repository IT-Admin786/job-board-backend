import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Type,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { AuthorizationError } from 'passport-oauth2';

import { HttpExceptionFilter } from '@/global-exception.filter';

const OAUTH_CANCELLED_MESSAGE = 'Sign-in was cancelled';
const OAUTH_FAILED_MESSAGE = 'Sign-in failed, please try again';

// Filter for OAuth callback routes. Anything that fails there - the provider
// redirecting back with ?error= (e.g. LinkedIn's user_cancelled_login, which
// passport-oauth2 raises as a non-HTTP AuthorizationError and would otherwise
// be a 500), a bad state cookie, or the login itself - sends the browser back
// to `redirectUrl` with ?error=. Without a redirect URL it replies like the
// global HttpExceptionFilter.
//
// Built per redirect URL by createOauthCallbackExceptionFilter() and passed to
// @UseFilters() as a class, so Nest injects the PinoLogger.
export class OauthCallbackExceptionFilter implements ExceptionFilter {
  private readonly httpExceptionFilter = new HttpExceptionFilter();

  constructor(
    private readonly logger: PinoLogger,
    private readonly redirectUrl: string | undefined,
  ) {
    this.logger.setContext(OauthCallbackExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (!(exception instanceof HttpException)) {
      this.logger.warn({ err: exception }, 'OAuth callback failed');
    }

    if (this.redirectUrl === undefined) {
      const httpException = this.toHttpException(exception);

      return this.httpExceptionFilter.catch(httpException, host);
    }

    const url = new URL(this.redirectUrl);
    url.searchParams.set('error', this.getMessage(exception));

    response.redirect(url.toString());
  }

  // A provider error (the user cancelling, a denied scope) is a 401; anything
  // else unexpected is a 500.
  private toHttpException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }

    const message = this.getMessage(exception);

    return exception instanceof AuthorizationError
      ? new UnauthorizedException(message)
      : new InternalServerErrorException(message);
  }

  // Only HttpException messages are ours to show; provider and unexpected
  // errors get a generic message.
  private getMessage(exception: unknown): string {
    if (exception instanceof HttpException) {
      return exception.message;
    }

    // LinkedIn reports a cancel as user_cancelled_login / user_cancelled_authorize.
    if (
      exception instanceof AuthorizationError &&
      exception.code.startsWith('user_cancelled')
    ) {
      return OAUTH_CANCELLED_MESSAGE;
    }

    return OAUTH_FAILED_MESSAGE;
  }
}

// An injectable OauthCallbackExceptionFilter bound to `redirectUrl`.
export function createOauthCallbackExceptionFilter(
  redirectUrl: string | undefined,
): Type<OauthCallbackExceptionFilter> {
  @Catch()
  @Injectable()
  class BoundOauthCallbackExceptionFilter extends OauthCallbackExceptionFilter {
    constructor(logger: PinoLogger) {
      super(logger, redirectUrl);
    }
  }

  return BoundOauthCallbackExceptionFilter;
}
