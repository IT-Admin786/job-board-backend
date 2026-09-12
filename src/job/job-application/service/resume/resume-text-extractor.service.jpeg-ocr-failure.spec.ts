import { BadRequestException } from '@nestjs/common';
import { createWorker } from 'tesseract.js';

import { buildMulterFile } from '@/job/job-application/service/resume/resume-test.spec-helper';
import { ResumeTextExtractorService } from '@/job/job-application/service/resume/resume-text-extractor.service';
import { ResumeFileFormatEnum } from '@/job/job-application/types';

jest.mock('tesseract.js', () => ({ createWorker: jest.fn() }));

// A well-formed-enough JPEG for validateJpegDimensions to accept (declares a
// plausible 100x100 frame) so these tests exercise the OCR call itself,
// not the pre-OCR dimension check.
function buildAcceptableJpegHeader(): Buffer {
  const header = Buffer.alloc(15);
  header.writeUInt16BE(0xffd8, 0);
  header.writeUInt16BE(0xffc0, 2);
  header.writeUInt16BE(11, 4);
  header.writeUInt8(8, 6);
  header.writeUInt16BE(100, 7);
  header.writeUInt16BE(100, 9);
  header.writeUInt8(1, 11);
  return header;
}

describe('ResumeTextExtractorService — JPEG OCR failure handling (mocked engine)', () => {
  let service: ResumeTextExtractorService;
  const createWorkerMock = createWorker as unknown as jest.Mock;

  beforeEach(() => {
    service = new ResumeTextExtractorService();
    jest.clearAllMocks();
  });

  it('converts an OCR engine crash into a generic, controlled 400 (no internal details leaked)', async () => {
    createWorkerMock.mockResolvedValue({
      recognize: jest
        .fn()
        .mockRejectedValue(
          new Error('tesseract native module segfaulted at 0x7f3a'),
        ),
      terminate: jest.fn().mockResolvedValue(undefined),
    });

    const file = buildMulterFile({ buffer: buildAcceptableJpegHeader() });

    await expect(
      service.extract(file, ResumeFileFormatEnum.JPEG),
    ).rejects.toThrow(
      new BadRequestException('Invalid or corrupted resume file.'),
    );
  });

  it('still terminates the worker even when recognize() throws', async () => {
    const terminate = jest.fn().mockResolvedValue(undefined);
    createWorkerMock.mockResolvedValue({
      recognize: jest.fn().mockRejectedValue(new Error('boom')),
      terminate,
    });

    const file = buildMulterFile({ buffer: buildAcceptableJpegHeader() });
    await expect(
      service.extract(file, ResumeFileFormatEnum.JPEG),
    ).rejects.toThrow();

    expect(terminate).toHaveBeenCalled();
  });

  it('returns a controlled timeout response — not a hung request — when OCR takes too long', async () => {
    jest.useFakeTimers();
    try {
      const terminate = jest.fn().mockResolvedValue(undefined);
      createWorkerMock.mockResolvedValue({
        recognize: jest.fn().mockImplementation(
          () =>
            new Promise(() => {
              /* never resolves — simulates OCR hanging */
            }),
        ),
        terminate,
      });

      const file = buildMulterFile({ buffer: buildAcceptableJpegHeader() });
      const resultPromise = service.extract(file, ResumeFileFormatEnum.JPEG);
      const assertion = expect(resultPromise).rejects.toThrow(
        new BadRequestException('Unable to read the uploaded resume.'),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      await assertion;
    } finally {
      jest.useRealTimers();
    }
  });

  it('never exposes the OCR engine crash message to the caller', async () => {
    createWorkerMock.mockResolvedValue({
      recognize: jest
        .fn()
        .mockRejectedValue(
          new Error('/internal/fs/path leaked in stack trace'),
        ),
      terminate: jest.fn().mockResolvedValue(undefined),
    });

    const file = buildMulterFile({ buffer: buildAcceptableJpegHeader() });

    try {
      await service.extract(file, ResumeFileFormatEnum.JPEG);
      throw new Error('expected extract() to throw');
    } catch (error) {
      expect((error as Error).message).not.toContain('/internal/fs/path');
    }
  });
});
