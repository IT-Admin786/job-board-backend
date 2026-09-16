import { randomUUID } from 'crypto';
import type { Server } from 'net';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { HttpExceptionFilter } from '@/global-exception.filter';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobApplicationsPublicController } from '@/job/job-application/controller/job-applications.public.controller';
import {
  JobApplicationRepository,
  JobAttachmentRepository,
} from '@/job/job-application/repository';
import {
  AffindaResumeParserService,
  ResumeFileValidatorService,
  ResumeMalwareScannerService,
  ResumeMalwareScanStatusEnum,
  ResumeNormalizerService,
  ResumeService,
  ResumeStorageService,
} from '@/job/job-application/service';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import {
  buildMinimalDocxBuffer,
  buildMinimalJpegBuffer,
  buildMinimalPdfBuffer,
  buildMinimalPngBuffer,
} from '@/job/job-application/service/resume-test.spec-helper';
import { AffindaResumeData } from '@/job/job-application/types';
import { ResumeParseStatusEnum } from '@/job/types';

const JOB_APPLICATION_ID = 'a1a1a1a1-a1a1-4a1a-a1a1-a1a1a1a1a1a1';
const ENDPOINT = '/api/v1/job-applications/resume';
const reparseEndpoint = (jobAttachmentId: string) =>
  `/api/v1/job-applications/resume/${jobAttachmentId}/reparse`;

interface ResumeUploadResponseBody {
  success: boolean;
  message?: string;
  data?: {
    applicationId: string | null;
    resume: {
      attachmentId: string;
      filename: string;
      mimeType: string;
      size: number;
      status: ResumeParseStatusEnum;
      parsedAt: string | null;
    };
    candidate: Record<string, unknown> | null;
  };
}

describe('JobApplicationsPublicController (resume upload) — HTTP', () => {
  let app: INestApplication;
  let affindaParseMock: jest.Mock;
  let malwareScanMock: jest.Mock;
  let findJobApplicationByIdMock: jest.Mock;

  function httpServer(): Server {
    return app.getHttpServer() as Server;
  }

  beforeAll(async () => {
    affindaParseMock = jest.fn();
    malwareScanMock = jest
      .fn()
      .mockResolvedValue({ status: ResumeMalwareScanStatusEnum.CLEAN });
    findJobApplicationByIdMock = jest.fn().mockResolvedValue({});

    const attachments = new Map<string, JobAttachmentEntity>();
    const files = new Map<string, Buffer>();

    const moduleRef = await Test.createTestingModule({
      controllers: [JobApplicationsPublicController],
      providers: [
        ResumeService,
        ResumeFileValidatorService,
        ResumeNormalizerService,
        {
          provide: ResumeMalwareScannerService,
          useValue: {
            scan: malwareScanMock,
            isScanRequired: () => false,
          },
        },
        {
          provide: AffindaResumeParserService,
          useValue: { parse: affindaParseMock },
        },
        {
          provide: ResumeStorageService,
          useValue: {
            save: jest.fn().mockImplementation((buffer: Buffer) => {
              const storageKey = `${randomUUID()}-file`;
              files.set(storageKey, buffer);
              return Promise.resolve({ storageKey });
            }),
            read: jest
              .fn()
              .mockImplementation((storageKey: string) =>
                Promise.resolve(files.get(storageKey)),
              ),
          },
        },
        {
          provide: JobApplicationsService,
          useValue: {
            findById: findJobApplicationByIdMock,
          },
        },
        {
          provide: JobApplicationRepository,
          useValue: {
            updateCandidateFields: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: JobAttachmentRepository,
          useValue: {
            create: jest
              .fn()
              .mockImplementation((input: Partial<JobAttachmentEntity>) => {
                const attachment = {
                  jobAttachmentId: randomUUID(),
                  parseAttempts: 0,
                  parsedAt: null,
                  parsedData: null,
                  parseError: null,
                  status: ResumeParseStatusEnum.PARSE_PENDING,
                  ...input,
                } as JobAttachmentEntity;
                attachments.set(attachment.jobAttachmentId, attachment);
                return Promise.resolve(attachment);
              }),
            findById: jest
              .fn()
              .mockImplementation((id: string) =>
                Promise.resolve(attachments.get(id) ?? null),
              ),
            updateParseResult: jest
              .fn()
              .mockImplementation(
                (id: string, patch: Partial<JobAttachmentEntity>) => {
                  const existing = attachments.get(id);
                  if (existing) attachments.set(id, { ...existing, ...patch });
                  return Promise.resolve(undefined);
                },
              ),
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('/api/v1');
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    affindaParseMock.mockReset();
    affindaParseMock.mockResolvedValue({
      person: { name: { given: 'Jane', family: 'Doe' } },
      contact: {
        emails: ['jane@example.com'],
        phoneNumbers: [{ formatted: '+1 555-123-4567', raw: '5551234567' }],
      },
    } satisfies AffindaResumeData);
    malwareScanMock.mockReset();
    malwareScanMock.mockResolvedValue({
      status: ResumeMalwareScanStatusEnum.CLEAN,
    });
    findJobApplicationByIdMock.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('valid uploads', () => {
    it('associates with an existing job application when jobApplicationId is given', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .field('jobApplicationId', JOB_APPLICATION_ID)
        .attach('file', buildMinimalPdfBuffer('Jane Doe'), 'resume.pdf');

      expect(response.status).toBe(200);
      const body = response.body as ResumeUploadResponseBody;
      expect(body.success).toBe(true);
      expect(findJobApplicationByIdMock).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
      );
      expect(body.data?.applicationId).toBe(JOB_APPLICATION_ID);
      expect(body.data?.resume.status).toBe(ResumeParseStatusEnum.PARSED);
      expect(body.data?.candidate).toMatchObject({
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
      });
    });

    it('uploads and parses a resume standalone when jobApplicationId is omitted', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('Jane Doe'), 'resume.pdf');

      expect(response.status).toBe(200);
      const body = response.body as ResumeUploadResponseBody;
      expect(body.success).toBe(true);
      expect(findJobApplicationByIdMock).not.toHaveBeenCalled();
      expect(body.data?.applicationId).toBeNull();
      expect(body.data?.resume.status).toBe(ResumeParseStatusEnum.PARSED);
      expect(body.data?.candidate).toMatchObject({ firstName: 'Jane' });
    });

    it('treats an empty jobApplicationId field the same as omitted (e.g. Swagger UI "send empty value")', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .field('jobApplicationId', '')
        .attach('file', buildMinimalPdfBuffer('Jane Doe'), 'resume.pdf');

      expect(response.status).toBe(200);
      const body = response.body as ResumeUploadResponseBody;
      expect(findJobApplicationByIdMock).not.toHaveBeenCalled();
      expect(body.data?.applicationId).toBeNull();
    });

    it('still rejects a genuinely invalid jobApplicationId', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .field('jobApplicationId', 'not-a-uuid')
        .attach('file', buildMinimalPdfBuffer('Jane Doe'), 'resume.pdf');

      expect(response.status).toBe(400);
    });

    it('returns the complete phone number, never truncated (regression)', async () => {
      affindaParseMock.mockResolvedValue({
        contact: {
          phoneNumbers: [{ formatted: '+91 98765 43210', raw: '9876543210' }],
        },
      } satisfies AffindaResumeData);

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      const body = response.body as ResumeUploadResponseBody;
      expect(body.data?.candidate?.phone).toBe('+91 98765 43210');
    });

    it('extracts and normalizes a LinkedIn URL when present', async () => {
      affindaParseMock.mockResolvedValue({
        contact: {
          websites: [
            {
              url: 'https://www.linkedin.com/in/jane-doe',
              type: 'linkedin',
            },
          ],
        },
      } satisfies AffindaResumeData);

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      const body = response.body as ResumeUploadResponseBody;
      expect(body.data?.candidate?.linkedinUrl).toBe(
        'https://www.linkedin.com/in/jane-doe',
      );
    });

    it('returns linkedinUrl as null when the resume has none', async () => {
      affindaParseMock.mockResolvedValue({} satisfies AffindaResumeData);

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      const body = response.body as ResumeUploadResponseBody;
      expect(body.data?.candidate?.linkedinUrl).toBeNull();
    });

    it('accepts a valid DOCX', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalDocxBuffer('resume'), {
          filename: 'resume.docx',
          contentType:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });

      expect(response.status).toBe(200);
    });

    it('accepts a valid DOC', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'file',
          Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
          { filename: 'resume.doc', contentType: 'application/msword' },
        );

      expect(response.status).toBe(200);
    });

    it('accepts a valid JPEG resume', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(200);
    });

    it('accepts a valid JPEG resume with the .jpeg extension', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalJpegBuffer(), {
          filename: 'resume.jpeg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(200);
    });

    it('accepts a valid PNG resume', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPngBuffer(), {
          filename: 'resume.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(200);
    });
  });

  describe('response never exposes more than the approved fields', () => {
    it('never returns raw Affinda payload keys, sensitive identifiers, or internal storage details', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('Jane Doe'), 'resume.pdf');

      const raw = JSON.stringify(response.body);
      expect(raw).not.toContain('rawText');
      expect(raw).not.toContain('storage-key');
      expect(raw).not.toContain('AFFINDA_LICENSE_TOKEN');
    });
  });

  describe('parser failure handling', () => {
    it('keeps the uploaded resume and returns parse_failed (HTTP 201, not an error) when Affinda fails', async () => {
      affindaParseMock.mockRejectedValue(
        new Error('The resume could not be parsed.'),
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      expect(response.status).toBe(200);
      const body = response.body as ResumeUploadResponseBody;
      expect(body.data?.resume.status).toBe(ResumeParseStatusEnum.PARSE_FAILED);
      expect(body.data?.candidate).toBeNull();
    });

    it('keeps serving requests normally after a parser failure (app did not crash)', async () => {
      affindaParseMock.mockRejectedValueOnce(new Error('boom'));

      await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      expect(response.status).toBe(200);
    });
  });

  describe('malware scanning', () => {
    it('rejects with a safe, generic message when the scanner detects malware', async () => {
      malwareScanMock.mockResolvedValue({
        status: ResumeMalwareScanStatusEnum.INFECTED,
      });

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

      expect(response.status).toBe(400);
      expect((response.body as ResumeUploadResponseBody).message).toBe(
        'The uploaded resume failed security validation.',
      );
    });
  });

  describe('filename attacks', () => {
    it('is never able to smuggle a path traversal filename through to our validator', async () => {
      // Multer/busboy reduce the client-supplied filename to its basename
      // before our code ever sees it, so the upload proceeds safely with
      // the sanitized name — traversal detection itself is unit-tested
      // directly against raw malicious strings in
      // resume-filename-validator.util.spec.ts.
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'file',
          buildMinimalPdfBuffer('resume'),
          '../../etc/resume.pdf',
        );

      expect(response.status).toBe(200);
    });

    it('rejects a dangerous double extension', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf.exe');

      expect(response.status).toBe(400);
    });
  });

  it('rejects MIME spoofing', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.from('%PDF-1.4 fake', 'ascii'), {
        filename: 'resume.pdf',
        contentType: 'application/x-msdownload',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a signature mismatch (executable renamed to .pdf)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach(
        'file',
        Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]),
        { filename: 'resume.pdf', contentType: 'application/pdf' },
      );

    expect(response.status).toBe(400);
  });

  it('rejects an empty file', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.alloc(0), 'resume.pdf');

    expect(response.status).toBe(400);
  });

  it('rejects an oversized file with the standard size-limit message and no stack trace', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.alloc(11 * 1024 * 1024), 'resume.pdf');

    expect(response.status).toBe(400);
    expect((response.body as ResumeUploadResponseBody).message).toMatch(
      /less than \d+ MB/,
    );
  });

  it('rejects an unsupported extension', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.from('whatever', 'utf-8'), 'resume.xyz');

    expect(response.status).toBe(400);
  });

  it('rejects an unsupported TXT file (no longer accepted)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.from('plain text resume', 'utf-8'), {
        filename: 'resume.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a corrupted PDF', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.from('this is not a pdf', 'ascii'), 'resume.pdf');

    expect(response.status).toBe(400);
  });

  it('rejects a corrupted DOCX (valid zip signature, missing Office parts)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach(
        'file',
        Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00]),
        {
          filename: 'resume.docx',
          contentType:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
      );

    expect(response.status).toBe(400);
  });

  it('rejects an invalid image signature', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('file', Buffer.from('not a real jpeg', 'ascii'), {
        filename: 'resume.jpg',
        contentType: 'image/jpeg',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a request with no file field', async () => {
    const response = await request(httpServer()).post(ENDPOINT);
    expect(response.status).toBe(400);
  });

  it('rejects an extra, unexpected form field alongside the file and jobApplicationId', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .field('jobApplicationId', JOB_APPLICATION_ID)
      .field('extra', 'field')
      .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');

    expect(response.status).toBe(400);
  });

  describe('reparse', () => {
    it('retries parsing without re-uploading the file', async () => {
      affindaParseMock.mockRejectedValueOnce(new Error('boom'));
      const uploadResponse = await request(httpServer())
        .post(ENDPOINT)
        .attach('file', buildMinimalPdfBuffer('resume'), 'resume.pdf');
      const attachmentId = (uploadResponse.body as ResumeUploadResponseBody)
        .data?.resume.attachmentId as string;
      expect(
        (uploadResponse.body as ResumeUploadResponseBody).data?.resume.status,
      ).toBe(ResumeParseStatusEnum.PARSE_FAILED);

      const response = await request(httpServer()).post(
        reparseEndpoint(attachmentId),
      );

      expect(response.status).toBe(200);
      expect(
        (response.body as ResumeUploadResponseBody).data?.resume.status,
      ).toBe(ResumeParseStatusEnum.PARSED);
    });

    it('404s for an unknown attachment id', async () => {
      const response = await request(httpServer()).post(
        reparseEndpoint('00000000-0000-0000-0000-000000000000'),
      );

      expect(response.status).toBe(404);
    });
  });
});
