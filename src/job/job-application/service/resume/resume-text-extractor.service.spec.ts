import { readFileSync } from 'fs';
import { join } from 'path';
import { BadRequestException } from '@nestjs/common';
import WordExtractor from 'word-extractor';

import {
  buildMinimalDocxBuffer,
  buildMinimalPdfBuffer,
  buildMulterFile,
} from '@/job/job-application/service/resume/resume-test.spec-helper';
import { ResumeTextExtractorService } from '@/job/job-application/service/resume/resume-text-extractor.service';
import {
  ResumeFileFormatEnum,
  TextExtractionStatusEnum,
} from '@/job/job-application/types';

const FIXTURES_DIR = join(__dirname, '__fixtures__');
function readFixture(name: string): Buffer {
  return readFileSync(join(FIXTURES_DIR, name));
}

jest.mock('word-extractor');

describe('ResumeTextExtractorService', () => {
  let service: ResumeTextExtractorService;

  beforeEach(() => {
    service = new ResumeTextExtractorService();
    jest.clearAllMocks();
  });

  it('extracts text from a valid PDF', async () => {
    const file = buildMulterFile({
      buffer: buildMinimalPdfBuffer(
        'Hello Resume, this is a sufficiently long PDF body',
      ),
    });
    const result = await service.extract(file, ResumeFileFormatEnum.PDF);

    expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
    expect(result.text).toContain('Hello Resume');
  });

  it('flags a PDF with too little extractable text as OCR_REQUIRED (scanned/image PDF)', async () => {
    const file = buildMulterFile({ buffer: buildMinimalPdfBuffer('x') });
    const result = await service.extract(file, ResumeFileFormatEnum.PDF);

    expect(result.status).toBe(TextExtractionStatusEnum.OCR_REQUIRED);
    expect(result.text).toBe('');
  });

  it('extracts text from a valid DOCX', async () => {
    const file = buildMulterFile({
      buffer: buildMinimalDocxBuffer('Hello DOCX Resume'),
    });
    const result = await service.extract(file, ResumeFileFormatEnum.DOCX);

    expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
    expect(result.text).toContain('Hello DOCX Resume');
  });

  it('extracts text from a DOC file via word-extractor', async () => {
    const mockExtract = jest.fn().mockResolvedValue({
      getBody: () => 'Hello DOC Resume',
    });
    (WordExtractor as unknown as jest.Mock).mockImplementation(() => ({
      extract: mockExtract,
    }));

    const file = buildMulterFile({ buffer: Buffer.from('fake ole content') });
    const result = await service.extract(file, ResumeFileFormatEnum.DOC);

    expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
    expect(result.text).toBe('Hello DOC Resume');
  });

  it('converts a word-extractor failure into a controlled 400', async () => {
    (WordExtractor as unknown as jest.Mock).mockImplementation(() => ({
      extract: jest.fn().mockRejectedValue(new Error('corrupt OLE stream')),
    }));

    const file = buildMulterFile({ buffer: Buffer.from('garbage') });
    await expect(
      service.extract(file, ResumeFileFormatEnum.DOC),
    ).rejects.toThrow(BadRequestException);
  });

  it('extracts text from a TXT file', async () => {
    const file = buildMulterFile({
      buffer: Buffer.from('  Plain resume text  ', 'utf-8'),
    });
    const result = await service.extract(file, ResumeFileFormatEnum.TXT);

    expect(result).toEqual({
      status: TextExtractionStatusEnum.SUCCESS,
      text: 'Plain resume text',
    });
  });

  it('extracts text from an RTF file', async () => {
    const file = buildMulterFile({
      buffer: Buffer.from('{\\rtf1\\ansi Hello RTF Resume}', 'ascii'),
    });
    const result = await service.extract(file, ResumeFileFormatEnum.RTF);

    expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
    expect(result.text).toBe('Hello RTF Resume');
  });

  it('reports OCR_NOT_AVAILABLE for GIF instead of pretending text was extracted', async () => {
    const file = buildMulterFile({ buffer: Buffer.from([0xff, 0xd8, 0xff]) });
    const result = await service.extract(file, ResumeFileFormatEnum.GIF);

    expect(result).toEqual({
      status: TextExtractionStatusEnum.OCR_NOT_AVAILABLE,
      text: '',
    });
  });

  describe('JPEG OCR (real tesseract.js engine, no mocking)', () => {
    it('runs OCR and extracts visible text from a real JPEG resume', async () => {
      const file = buildMulterFile({
        buffer: readFixture('synthetic-resume-complete.jpg'),
      });
      const result = await service.extract(file, ResumeFileFormatEnum.JPEG);

      expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
      expect(result.text).toContain('John Smith');
      expect(result.text).toContain('john.smith@example.com');
      expect(result.text).toContain('555 123 4567');
      expect(result.text).toContain('Java');
    }, 30_000);

    it('extracts only what is visible from a partial JPEG resume', async () => {
      const file = buildMulterFile({
        buffer: readFixture('synthetic-resume-partial.jpg'),
      });
      const result = await service.extract(file, ResumeFileFormatEnum.JPEG);

      expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
      expect(result.text).toContain('John Smith');
      expect(result.text).toContain('john@example.com');
    }, 30_000);

    it('succeeds with empty/near-empty text for a blank image rather than fabricating content', async () => {
      const file = buildMulterFile({
        buffer: readFixture('synthetic-resume-blank.jpg'),
      });
      const result = await service.extract(file, ResumeFileFormatEnum.JPEG);

      expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
      expect(result.text.trim().length).toBeLessThan(5);
    }, 30_000);

    it('extracts script-like/shell-like text as inert plain text, never executing it', async () => {
      const file = buildMulterFile({
        buffer: readFixture('synthetic-resume-malicious-text.jpg'),
      });
      const result = await service.extract(file, ResumeFileFormatEnum.JPEG);

      expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
      expect(result.text).toContain('<script>alert(1)</script>');
      expect(result.text.toLowerCase()).toContain('rm -rf');
    }, 30_000);

    it('rejects a JPEG whose header declares implausible/decompression-bomb-style dimensions before running OCR', async () => {
      const bombHeader = Buffer.alloc(15);
      bombHeader.writeUInt16BE(0xffd8, 0);
      bombHeader.writeUInt16BE(0xffc0, 2);
      bombHeader.writeUInt16BE(11, 4);
      bombHeader.writeUInt8(8, 6);
      bombHeader.writeUInt16BE(60000, 7);
      bombHeader.writeUInt16BE(60000, 9);
      bombHeader.writeUInt8(1, 11);

      const file = buildMulterFile({ buffer: bombHeader });
      await expect(
        service.extract(file, ResumeFileFormatEnum.JPEG),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('PNG OCR (real tesseract.js engine, no mocking)', () => {
    it('runs OCR and extracts visible text from a real PNG resume', async () => {
      const file = buildMulterFile({
        buffer: readFixture('synthetic-resume-complete.png'),
      });
      const result = await service.extract(file, ResumeFileFormatEnum.PNG);

      expect(result.status).toBe(TextExtractionStatusEnum.SUCCESS);
      expect(result.text).toContain('John Smith');
      expect(result.text).toContain('john.smith@example.com');
    }, 30_000);

    it('rejects a PNG whose header declares implausible/decompression-bomb-style dimensions before running OCR', async () => {
      const bombHeader = Buffer.alloc(24);
      bombHeader.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
      bombHeader.writeUInt32BE(13, 8);
      bombHeader.write('IHDR', 12, 'ascii');
      bombHeader.writeUInt32BE(60000, 16);
      bombHeader.writeUInt32BE(60000, 20);

      const file = buildMulterFile({ buffer: bombHeader });
      await expect(
        service.extract(file, ResumeFileFormatEnum.PNG),
      ).rejects.toThrow(BadRequestException);
    });
  });

  it('converts a corrupted PDF error into a controlled, generic 400', async () => {
    const file = buildMulterFile({
      buffer: Buffer.from('%PDF-not really valid'),
    });
    await expect(
      service.extract(file, ResumeFileFormatEnum.PDF),
    ).rejects.toThrow(BadRequestException);
  });
});
