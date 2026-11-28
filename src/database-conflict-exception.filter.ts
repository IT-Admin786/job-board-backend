import { ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

import {
  DEFAULT_UNIQUE_VIOLATION_MESSAGE,
  UNIQUE_CONSTRAINT_MESSAGES,
  UNIQUE_VIOLATION_CODE,
} from '@/shared/constants';
import { HttpExceptionFilter } from './global-exception.filter';

type PostgresDriverError = {
  code?: string;
  constraint?: string;
};

// Global filter that turns a database unique index violation (e.g. two
// requests inserting the same row at once, after both passed the service's
// existence check) into a 409, replying like the global HttpExceptionFilter.
// Every other query error goes to Nest's default handling unchanged.
@Catch(QueryFailedError)
export class DatabaseConflictExceptionFilter extends BaseExceptionFilter {
  private readonly httpExceptionFilter = new HttpExceptionFilter();

  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const { code, constraint } = exception.driverError as PostgresDriverError;

    if (code !== UNIQUE_VIOLATION_CODE) {
      return super.catch(exception, host);
    }

    const message =
      (constraint && UNIQUE_CONSTRAINT_MESSAGES[constraint]) ??
      DEFAULT_UNIQUE_VIOLATION_MESSAGE;

    this.httpExceptionFilter.catch(new ConflictException(message), host);
  }
}
