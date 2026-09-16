import { BadRequestException } from '@nestjs/common';

import { RESUME_MAX_FILE_SIZE_BYTES } from '@/job/job-application/constants';
import { ResumeFileValidatorService } from '@/job/job-application/service/resume-file-validator.service';
import {
  buildMinimalDocxBuffer,
  buildMinimalJpegBuffer,
  buildMinimalPdfBuffer,
  buildMinimalPngBuffer,
  buildMulterFile,
} from '@/job/job-application/service/resume-test.spec-helper';
import { ResumeFileFormatEnum } from '@/job/job-application/types';

describe('ResumeFileValidatorService', () => {
  let service: ResumeFileValidatorService;

  beforeEach(() => {
    service = new ResumeFileValidatorService();
  });

  it('accepts a valid PDF', () => {
    const buffer = buildMinimalPdfBuffer('hello');
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/pdf',
      buffer,
    });

    expect(service.validate(file)).toEqual({
      format: ResumeFileFormatEnum.PDF,
      fileName: 'resume.pdf',
    });
  });

  it('accepts a valid DOCX', () => {
    const buffer = buildMinimalDocxBuffer('hello');
    const file = buildMulterFile({
      originalname: 'resume.docx',
      mimetype:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer,
    });

    expect(service.validate(file).format).toBe(ResumeFileFormatEnum.DOCX);
  });

  it('accepts a valid DOC', () => {
    const file = buildMulterFile({
      originalname: 'resume.doc',
      mimetype: 'application/msword',
      buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
    });

    expect(service.validate(file).format).toBe(ResumeFileFormatEnum.DOC);
  });

  it('accepts a valid JPEG', () => {
    const buffer = buildMinimalJpegBuffer();
    const file = buildMulterFile({
      originalname: 'resume.jpg',
      mimetype: 'image/jpeg',
      buffer,
    });

    expect(service.validate(file).format).toBe(ResumeFileFormatEnum.JPEG);
  });

  it('accepts a valid JPEG with the .jpeg extension', () => {
    const buffer = buildMinimalJpegBuffer();
    const file = buildMulterFile({
      originalname: 'resume.jpeg',
      mimetype: 'image/jpeg',
      buffer,
    });

    expect(service.validate(file).format).toBe(ResumeFileFormatEnum.JPEG);
  });

  it('rejects an unsupported TXT extension (no longer accepted)', () => {
    const file = buildMulterFile({
      originalname: 'resume.txt',
      mimetype: 'text/plain',
      buffer: Buffer.from('Plain text resume content', 'utf-8'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('throws when no file is provided', () => {
    expect(() => service.validate(undefined)).toThrow(BadRequestException);
  });

  it('rejects an empty file', () => {
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.alloc(0),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects an oversized file', () => {
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-', 'ascii'),
    });
    file.size = RESUME_MAX_FILE_SIZE_BYTES;

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects an unsupported extension', () => {
    const file = buildMulterFile({
      originalname: 'resume.xyz',
      mimetype: 'application/octet-stream',
      buffer: Buffer.from('whatever', 'utf-8'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects MIME spoofing (declared PDF mimetype, extension mismatch)', () => {
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/x-msdownload',
      buffer: Buffer.from('%PDF-1.4 fake', 'ascii'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects extension spoofing: an executable renamed to .pdf', () => {
    // MZ header (Windows executable), renamed with a .pdf extension and
    // mimetype, no PDF magic bytes present.
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects a corrupted PDF (wrong magic bytes)', () => {
    const file = buildMulterFile({
      originalname: 'resume.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('this is not a pdf', 'ascii'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects a corrupted DOCX (valid zip magic bytes, invalid internal structure)', () => {
    const file = buildMulterFile({
      originalname: 'resume.docx',
      mimetype:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00]),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects an invalid image signature', () => {
    const file = buildMulterFile({
      originalname: 'resume.jpg',
      mimetype: 'image/jpeg',
      buffer: Buffer.from('not a real jpeg', 'ascii'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('accepts a valid PNG', () => {
    const buffer = buildMinimalPngBuffer();
    const file = buildMulterFile({
      originalname: 'resume.png',
      mimetype: 'image/png',
      buffer,
    });

    expect(service.validate(file).format).toBe(ResumeFileFormatEnum.PNG);
  });

  it('rejects an invalid PNG signature', () => {
    const file = buildMulterFile({
      originalname: 'resume.png',
      mimetype: 'image/png',
      buffer: Buffer.from('not a real png', 'ascii'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects PNG MIME spoofing (declared PNG mimetype, JPEG extension)', () => {
    const file = buildMulterFile({
      originalname: 'resume.jpg',
      mimetype: 'image/png',
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });

  it('rejects a dangerous double extension', () => {
    const file = buildMulterFile({
      originalname: 'resume.pdf.exe',
      mimetype: 'application/pdf',
      buffer: buildMinimalPdfBuffer('hello'),
    });

    expect(() => service.validate(file)).toThrow(BadRequestException);
  });
});
