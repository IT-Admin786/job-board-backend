import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  PayloadTooLargeException,
} from '@nestjs/common';

import { env } from '@/env';
import { ResumeUploadExceptionFilter } from '@/job/job-application/filters/resume-upload-exception.filter';

function createMockHost() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('ResumeUploadExceptionFilter', () => {
  let filter: ResumeUploadExceptionFilter;

  beforeEach(() => {
    filter = new ResumeUploadExceptionFilter();
  });

  it('rewrites PayloadTooLargeException into the standard size-limit message', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new PayloadTooLargeException(), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: `Resume file must be less than ${env.RESUME_MAX_FILE_SIZE_MB} MB.`,
    });
  });

  it('rewrites Multer\'s "Unexpected field" message into a safe, generic one', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new BadRequestException('Unexpected field'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: 'Resume file is required.',
    });
  });

  it('passes through other exceptions with their own status and message', () => {
    const { host, status, json } = createMockHost();
    filter.catch(
      new BadRequestException('Unsupported resume file format.'),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: 'Unsupported resume file format.',
    });
  });

  it('never leaks internal exception details for unrelated HttpExceptions', () => {
    const { host, status, json } = createMockHost();
    filter.catch(new ForbiddenException(), host);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: 'Forbidden',
    });
  });
});
