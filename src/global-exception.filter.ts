import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const expResponse = exception.getResponse();
    let message: unknown = InternalServerErrorException.prototype.message;

    if (expResponse instanceof Object && 'message' in expResponse) {
      message = expResponse.message;
    }

    response.status(status).json({
      success: false,
      message: message,
    });
  }
}
