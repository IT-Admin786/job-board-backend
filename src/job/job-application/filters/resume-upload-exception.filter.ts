import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Response } from 'express';

import { env } from '@/env';

/**
 * Route-scoped filter for the resume upload endpoint. The global
 * HttpExceptionFilter doesn't special-case Multer's rejections: a file over
 * the size limit surfaces as PayloadTooLargeException, and an unexpected
 * field (we only accept the "resume" field) surfaces as a raw
 * "Unexpected field" BadRequestException. Both are rewritten here into the
 * project's standard {success, message} shape without leaking Multer's
 * internal wording.
 */
@Catch(HttpException)
export class ResumeUploadExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof PayloadTooLargeException) {
      response.status(400).json({
        success: false,
        message: `Resume file must be less than ${env.RESUME_MAX_FILE_SIZE_MB} MB.`,
      });
      return;
    }

    const status = exception.getStatus();
    const expResponse = exception.getResponse();
    let message: unknown = InternalServerErrorException.prototype.message;

    if (expResponse instanceof Object && 'message' in expResponse) {
      message = expResponse.message;
    }

    if (
      exception instanceof BadRequestException &&
      typeof message === 'string' &&
      message.startsWith('Unexpected field')
    ) {
      message = 'Resume file is required.';
    }

    response.status(status).json({ success: false, message });
  }
}
