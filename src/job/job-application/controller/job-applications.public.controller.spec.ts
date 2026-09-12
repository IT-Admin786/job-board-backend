import type { Server } from 'net';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createWorker } from 'tesseract.js';

import { HttpExceptionFilter } from '@/global-exception.filter';
import { JobApplicationsPublicController } from '@/job/job-application/controller/job-applications.public.controller';
import {
  ResumeFileValidatorService,
  ResumeMalwareScannerService,
  ResumeParserService,
  ResumeTextExtractorService,
  ResumeUploadService,
} from '@/job/job-application/service';
import { ResumeMalwareScanStatusEnum } from '@/job/job-application/service/resume-malware-scanner.service';
import {
  buildMinimalDocxBuffer,
  buildMinimalJpegBuffer,
  buildMinimalPdfBuffer,
  buildMinimalPngBuffer,
} from '@/job/job-application/service/resume-test.spec-helper';

jest.mock('tesseract.js');

const mockedCreateWorker = createWorker as jest.MockedFunction<
  typeof createWorker
>;

/** Stubs the OCR engine so these HTTP tests exercise the upload pipeline (validation, security checks, response mapping) without depending on tesseract's actual recognition of checked-in image fixtures. */
function mockOcrText(text: string): void {
  mockedCreateWorker.mockResolvedValue({
    recognize: jest.fn().mockResolvedValue({ data: { text } }),
    terminate: jest.fn().mockResolvedValue(undefined),
  } as unknown as Awaited<ReturnType<typeof createWorker>>);
}

const ENDPOINT = '/api/v1/job-applications/resume/upload';

interface ResumeUploadResponseBody {
  success: boolean;
  message?: string;
  data?: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    email?: string;
    primaryMobile?: string;
    alternateMobile?: string;
    yearsOfExperience?: number;
    gender?: string;
    dob?: string;
    linkedinUrl?: string;
  };
}

/** supertest types `Response.body` as `any` — this narrows it for the shape our endpoint returns. */
function parseBody(response: request.Response): ResumeUploadResponseBody {
  return response.body as ResumeUploadResponseBody;
}

describe('JobApplicationsPublicController (resume upload) — HTTP', () => {
  let app: INestApplication;
  let malwareScanner: ResumeMalwareScannerService;
  let resumeParser: ResumeParserService;
  let originalScanRequired: string | undefined;

  // INestApplication#getHttpServer() is typed `any`; narrow it once here so
  // every call site passes a properly typed value to supertest's request().
  function httpServer(): Server {
    return app.getHttpServer() as Server;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [JobApplicationsPublicController],
      providers: [
        ResumeUploadService,
        ResumeFileValidatorService,
        ResumeMalwareScannerService,
        ResumeTextExtractorService,
        ResumeParserService,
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

    malwareScanner = moduleRef.get(ResumeMalwareScannerService);
    resumeParser = moduleRef.get(ResumeParserService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    originalScanRequired = process.env.RESUME_MALWARE_SCAN_REQUIRED;
    jest.restoreAllMocks();
  });

  afterEach(() => {
    if (originalScanRequired === undefined) {
      delete process.env.RESUME_MALWARE_SCAN_REQUIRED;
    } else {
      process.env.RESUME_MALWARE_SCAN_REQUIRED = originalScanRequired;
    }
  });

  describe('valid uploads', () => {
    it('accepts a valid PDF and maps it onto the job_applications fields it supports', async () => {
      const buffer = buildMinimalPdfBuffer(
        'Jane Doe\njane.doe@example.com\n+1 555-123-4567\n5 years experience',
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.success).toBe(true);
      expect(body.data?.firstName).toBe('Jane');
      expect(body.data?.lastName).toBe('Doe');
      expect(body.data?.primaryMobile).toBe('5551234567');
      expect(body.data?.yearsOfExperience).toBe(5);
      // No "Gender:"/"Date of Birth:" label in this fixture, so both come
      // back as explicit null rather than a fabricated value.
      expect(body.data?.gender).toBeNull();
      expect(body.data?.dob).toBeNull();
    });

    it('returns the complete phone number over HTTP, never truncated to 8 digits (regression)', async () => {
      const buffer = buildMinimalPdfBuffer('Jane Doe\n+91 9876543210');

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.primaryMobile).toBe('9876543210');
      expect(body.data?.primaryMobile).not.toBe('98765432');
    });

    it('extracts and normalizes a LinkedIn URL over HTTP when present', async () => {
      const buffer = buildMinimalPdfBuffer(
        'Jane Doe\nLinkedIn: linkedin.com/in/jane-doe',
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.linkedinUrl).toBe('https://linkedin.com/in/jane-doe');
    });

    it('returns linkedinUrl as null when the resume has no LinkedIn URL', async () => {
      const buffer = buildMinimalPdfBuffer('Jane Doe\njane.doe@example.com');

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.linkedinUrl).toBeNull();
    });

    it('extracts gender and date of birth only when explicitly labeled in the resume', async () => {
      const buffer = buildMinimalPdfBuffer(
        'Jane Doe\nGender: Female\nDate of Birth: 1990-01-15',
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.gender).toBe('FEMALE');
      expect(body.data?.dob).toBe('1990-01-15');
    });

    it('accepts a valid DOCX', async () => {
      const buffer = buildMinimalDocxBuffer('John Smith\n+1 555-987-6543');

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.docx',
          contentType:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.success).toBe(true);
      expect(body.data).toHaveProperty('firstName', 'John');
      expect(body.data).toHaveProperty('lastName', 'Smith');
    });

    it('accepts a valid TXT file', async () => {
      const buffer = Buffer.from('Alice Example\n+1 555-222-3333', 'utf-8');

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.txt',
          contentType: 'text/plain',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.firstName).toBe('Alice');
      expect(body.data?.primaryMobile).toBe('5552223333');
    });

    it('accepts a valid RTF file', async () => {
      const buffer = Buffer.from(
        '{\\rtf1\\ansi Bob Resume\\par +1 555-444-5555}',
        'ascii',
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.rtf',
          contentType: 'application/rtf',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.primaryMobile).toBe('5554445555');
    });

    it('accepts a valid JPEG resume and extracts fields via OCR', async () => {
      mockOcrText('John Smith\n555 123 4567');
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.success).toBe(true);
      expect(body.data?.firstName).toBe('John');
      expect(body.data?.lastName).toBe('Smith');
      expect(body.data?.primaryMobile).toContain('5551234567');
    });

    it('accepts a valid PNG resume and extracts fields via OCR', async () => {
      mockOcrText('John Smith\njohn.smith@example.com');
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalPngBuffer(), {
          filename: 'resume.png',
          contentType: 'image/png',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.success).toBe(true);
      expect(body.data?.firstName).toBe('John');
      expect(body.data?.lastName).toBe('Smith');
      expect(body.data?.email).toBe('john.smith@example.com');
    });

    it('rejects a fake PNG (correct extension, invalid signature)', async () => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', Buffer.from('not a real png', 'ascii'), {
          filename: 'resume.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(400);
      expect(parseBody(response).success).toBe(false);
    });

    it('extracts only what is visible in a partial JPEG resume, leaving the rest null', async () => {
      mockOcrText('John Smith');
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.data?.firstName).toBe('John');
      expect(body.data?.lastName).toBe('Smith');
      expect(body.data?.primaryMobile).toBeNull();
      expect(body.data?.alternateMobile).toBeNull();
      expect(body.data?.yearsOfExperience).toBeNull();
    });

    it('returns every field as null for a blank JPEG rather than fabricating data', async () => {
      mockOcrText('');
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      // Nothing was extracted, so every approved field is explicitly null
      // rather than fabricated or silently omitted.
      expect(body.data).toEqual({
        firstName: null,
        middleName: null,
        lastName: null,
        email: null,
        primaryMobile: null,
        alternateMobile: null,
        yearsOfExperience: null,
        gender: null,
        dob: null,
        linkedinUrl: null,
      });
    });

    it('treats script-like/shell-like text found inside a JPEG (via OCR) as inert plain text', async () => {
      mockOcrText('<script>alert(1)</script>\nrm -rf /');
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });
      const body = parseBody(response);

      expect(response.status).toBeLessThan(300);
      expect(body.success).toBe(true);
      // Neither a name nor a phone number, so it never populates any field —
      // the key assertion is that OCR text is only ever parsed as data, and
      // the request completes normally rather than executing anything.
      expect(body.data?.firstName).toBeNull();
    });

    it('rejects an oversized JPEG (>= 5MB) the same way as any other oversized resume', async () => {
      const oversized = Buffer.concat([
        buildMinimalJpegBuffer(),
        Buffer.alloc(5 * 1024 * 1024, 'a'),
      ]);

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', oversized, {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(400);
      expect(parseBody(response)).toEqual({
        success: false,
        message: 'Resume file must be less than 5 MB.',
      });
    });

    it('rejects a malware-positive JPEG with only the generic security message', async () => {
      jest
        .spyOn(malwareScanner, 'scan')
        .mockResolvedValue({ status: ResumeMalwareScanStatusEnum.INFECTED });

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalJpegBuffer(), {
          filename: 'resume.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(400);
      expect(parseBody(response)).toEqual({
        success: false,
        message: 'The uploaded resume failed security validation.',
      });
    });

    it('rejects a .doc upload that only has the right magic bytes but no genuine OLE content, safely and without a stack trace', async () => {
      // A byte-perfect legacy .doc (OLE compound file) is impractical to
      // hand-build for a fixture; real DOC dispatch/extraction (via
      // word-extractor) is covered with a mock in
      // resume-text-extractor.service.spec.ts. Here we confirm the real
      // pipeline fails a non-genuine OLE file safely end-to-end.
      const buffer = Buffer.from([
        0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0,
      ]);

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.doc',
          contentType: 'application/msword',
        });
      const body = parseBody(response);

      expect(response.status).toBe(400);
      expect(body.success).toBe(false);
      expect(body.message).not.toMatch(/stack|exception|at Object/i);
    });
  });

  describe('response never exposes more than the approved job_applications fields', () => {
    it('never returns extractedText/rawText/parserOutput, sensitive identifiers, or unapproved DB columns', async () => {
      const buffer = buildMinimalPdfBuffer(
        [
          'Jane Doe',
          'jane.doe@example.com',
          '+1 555-123-4567',
          'SSN: 123-45-6789',
          'PAN: TESTPAN123',
          'Bank Account: 123456789',
          'Credit Card: 4111111111111111',
        ].join('\n'),
      );

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buffer, {
          filename: 'resume.pdf',
          contentType: 'application/pdf',
        });
      const body = parseBody(response);

      // Every approved field is always present (as null when not extracted)
      // and nothing else — no extractedText/ssn/panNumber/bankAccount/
      // creditCard or any other unapproved key ever leaks into the response.
      expect(Object.keys(body.data ?? {}).sort()).toEqual(
        [
          'firstName',
          'middleName',
          'lastName',
          'email',
          'primaryMobile',
          'alternateMobile',
          'yearsOfExperience',
          'gender',
          'dob',
          'linkedinUrl',
        ].sort(),
      );

      // This fixture has no explicit "Gender:"/"Date of Birth:" label, so
      // both come back as explicit null rather than a fabricated value.
      // The email is legitimately extracted — it's the applicant's own
      // contact info, not a leak.
      expect(body.data?.gender).toBeNull();
      expect(body.data?.dob).toBeNull();
      expect(body.data?.email).toBe('jane.doe@example.com');

      const raw = JSON.stringify(body);
      expect(raw).not.toContain('123-45-6789');
      expect(raw).not.toContain('TESTPAN123');
      expect(raw).not.toContain('4111111111111111');
      expect(raw).not.toMatch(
        /extractedText|rawText|rawResume|parserOutput|skills|status|reviewedBy|agreeToTerms|eSignature|socialSecurityNumber/i,
      );
    });
  });

  describe('filename attacks', () => {
    it.each([
      ['resume.pdf.exe'],
      ['resume.docx.exe'],
      ['resume.jpg.exe'],
      ['resume.exe.jpg'],
    ])('rejects a dangerous double extension: %s', async (filename) => {
      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach('resume', buildMinimalPdfBuffer('hello'), {
          filename,
          contentType: 'application/pdf',
        });

      expect(response.status).toBe(400);
      expect(parseBody(response).success).toBe(false);
    });

    it.each([['../../resume.pdf'], ['..\\resume.pdf']])(
      'is never able to smuggle a path traversal filename through to our validator: %s',
      async (filename) => {
        // Multer/busboy already reduce the client-supplied filename to its
        // basename before our code ever sees it, so no traversal is possible
        // by the time ResumeFileValidatorService runs — the upload proceeds
        // safely with the sanitized name. The traversal-detection logic
        // itself is still unit-tested directly against raw malicious strings
        // in resume-filename-validator.util.spec.ts.
        const response = await request(httpServer())
          .post(ENDPOINT)
          .attach(
            'resume',
            buildMinimalPdfBuffer('hello, this is long enough text'),
            {
              filename,
              contentType: 'application/pdf',
            },
          );

        expect(response.status).toBeLessThan(300);
      },
    );
  });

  it('rejects MIME spoofing', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from('not really a pdf'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
    expect(parseBody(response).success).toBe(false);
  });

  it('rejects a signature mismatch (executable renamed to .pdf)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from([0x4d, 0x5a, 0x90, 0x00]), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
  });

  it('rejects an empty file', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.alloc(0), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
    expect(parseBody(response).success).toBe(false);
  });

  it('rejects an oversized file (>= 5MB) with the standard size-limit message and no stack trace', async () => {
    const oversized = Buffer.concat([
      Buffer.from('%PDF-1.4\n'),
      Buffer.alloc(5 * 1024 * 1024, 'a'),
    ]);

    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', oversized, {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
    expect(parseBody(response)).toEqual({
      success: false,
      message: 'Resume file must be less than 5 MB.',
    });
  });

  it('rejects an unsupported extension', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from('whatever'), {
        filename: 'resume.xyz',
        contentType: 'application/octet-stream',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a corrupted PDF', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from('this is not a pdf at all'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a corrupted DOCX (valid zip signature, missing Office parts)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]), {
        filename: 'resume.docx',
        contentType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

    expect(response.status).toBe(400);
  });

  it('rejects an invalid image signature', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', Buffer.from('not a real jpeg'), {
        filename: 'resume.jpg',
        contentType: 'image/jpeg',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a request with no file field', async () => {
    const response = await request(httpServer()).post(ENDPOINT);
    expect(response.status).toBe(400);
    expect(parseBody(response).success).toBe(false);
  });

  it('rejects an extra, unexpected form field alongside the file (fields: 0)', async () => {
    const response = await request(httpServer())
      .post(ENDPOINT)
      .field('extra', 'not allowed')
      .attach('resume', buildMinimalPdfBuffer('hello'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
    expect(parseBody(response).success).toBe(false);
  });

  it('treats script text in the resume as inert content, never executing it', async () => {
    const buffer = Buffer.from(
      'John Doe\n<script>alert("XSS")</script>\n+1 555-000-1111',
      'utf-8',
    );

    const response = await request(httpServer())
      .post(ENDPOINT)
      .attach('resume', buffer, {
        filename: 'resume.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBeLessThan(300);
    expect(parseBody(response).data?.firstName).toBe('John');
  });

  describe('malware scanning', () => {
    it('rejects with a safe, generic message when the scanner detects malware', async () => {
      jest
        .spyOn(malwareScanner, 'scan')
        .mockResolvedValue({ status: ResumeMalwareScanStatusEnum.INFECTED });

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'resume',
          buildMinimalPdfBuffer('hello world, this is long enough'),
          {
            filename: 'resume.pdf',
            contentType: 'application/pdf',
          },
        );

      expect(response.status).toBe(400);
      expect(parseBody(response)).toEqual({
        success: false,
        message: 'The uploaded resume failed security validation.',
      });
    });

    it('rejects when the scanner is unavailable and RESUME_MALWARE_SCAN_REQUIRED=true', async () => {
      process.env.RESUME_MALWARE_SCAN_REQUIRED = 'true';

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'resume',
          buildMinimalPdfBuffer('hello world, this is long enough'),
          {
            filename: 'resume.pdf',
            contentType: 'application/pdf',
          },
        );

      expect(response.status).toBe(400);
      expect(parseBody(response).message).toBe(
        'The resume could not be safely processed.',
      );
    });

    it('proceeds when the scanner is unavailable and RESUME_MALWARE_SCAN_REQUIRED=false', async () => {
      process.env.RESUME_MALWARE_SCAN_REQUIRED = 'false';

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'resume',
          buildMinimalPdfBuffer('John Doe +1 555-123-9999 more text here'),
          {
            filename: 'resume.pdf',
            contentType: 'application/pdf',
          },
        );

      expect(response.status).toBeLessThan(300);
      expect(parseBody(response).success).toBe(true);
    });
  });

  describe('parser failure handling', () => {
    it('returns a controlled 4xx (not a 500 or a crash) when the parser throws unexpectedly', async () => {
      jest.spyOn(resumeParser, 'parse').mockImplementation(() => {
        throw new Error('unexpected regex engine failure');
      });

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'resume',
          buildMinimalPdfBuffer('hello world, this is long enough text'),
          {
            filename: 'resume.pdf',
            contentType: 'application/pdf',
          },
        );

      expect(response.status).toBe(400);
      expect(parseBody(response).message).not.toMatch(
        /at Object|at Function|\.ts:\d+/,
      );
    });

    it('keeps serving requests normally after a parser failure (app did not crash)', async () => {
      jest.restoreAllMocks();

      const response = await request(httpServer())
        .post(ENDPOINT)
        .attach(
          'resume',
          buildMinimalPdfBuffer('Jane Doe +1 555-123-4567 plenty of text'),
          {
            filename: 'resume.pdf',
            contentType: 'application/pdf',
          },
        );

      expect(response.status).toBeLessThan(300);
      expect(parseBody(response).success).toBe(true);
    });
  });
});
