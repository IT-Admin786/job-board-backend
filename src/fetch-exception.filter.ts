import {
  ArgumentsHost,
  BadGatewayException,
  Catch,
  GatewayTimeoutException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

import {
  FETCH_FAILURE_MESSAGES,
  FETCH_TIMEOUT_ERROR_NAME,
  UPSTREAM_FAILURE_MESSAGE,
  UPSTREAM_TIMEOUT_MESSAGE,
} from '@/shared/constants';
import { HttpExceptionFilter } from './global-exception.filter';

// Global filter that turns an unhandled fetch rejection into a reply like the
// global HttpExceptionFilter's:
// - 504 when the request's AbortSignal.timeout() fired;
// - 502 when the upstream service could not be reached, or dropped the
//   connection mid-body.
// Every other TypeError or DOMException is a bug, so it goes to Nest's
// default handling unchanged.
@Catch(TypeError, DOMException)
export class FetchExceptionFilter extends BaseExceptionFilter {
  private readonly httpExceptionFilter = new HttpExceptionFilter();

  catch(exception: TypeError | DOMException, host: ArgumentsHost) {
    if (
      exception instanceof DOMException &&
      exception.name === FETCH_TIMEOUT_ERROR_NAME
    ) {
      return this.httpExceptionFilter.catch(
        new GatewayTimeoutException(UPSTREAM_TIMEOUT_MESSAGE),
        host,
      );
    }

    if (
      exception instanceof TypeError &&
      FETCH_FAILURE_MESSAGES.includes(exception.message)
    ) {
      return this.httpExceptionFilter.catch(
        new BadGatewayException(UPSTREAM_FAILURE_MESSAGE),
        host,
      );
    }

    return super.catch(exception, host);
  }
}
