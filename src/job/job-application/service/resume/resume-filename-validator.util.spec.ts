import { BadRequestException } from '@nestjs/common';

import { sanitizeAndValidateResumeFileName } from '@/job/job-application/service/resume/resume-filename-validator.util';

describe('sanitizeAndValidateResumeFileName', () => {
  it('returns the basename for a normal filename', () => {
    expect(sanitizeAndValidateResumeFileName('resume.pdf')).toBe('resume.pdf');
  });

  it.each([
    ['../../resume.pdf'],
    ['..\\resume.pdf'],
    ['../../../etc/passwd'],
    ['foo/../resume.pdf'],
    ['resume.pdf\0.exe'],
    ['resume\x01.pdf'],
  ])('rejects path traversal / control characters: %s', (name) => {
    expect(() => sanitizeAndValidateResumeFileName(name)).toThrow(
      BadRequestException,
    );
  });

  it('rejects a percent-encoded traversal sequence', () => {
    expect(() =>
      sanitizeAndValidateResumeFileName('%2e%2e%2fresume.pdf'),
    ).toThrow(BadRequestException);
  });

  it.each([
    ['resume.pdf.exe'],
    ['resume.docx.exe'],
    ['resume.exe'],
    ['resume.php.pdf'],
    ['resume.sh'],
    ['resume.js'],
    ['resume.html'],
  ])('rejects a dangerous extension anywhere in the name: %s', (name) => {
    expect(() => sanitizeAndValidateResumeFileName(name)).toThrow(
      BadRequestException,
    );
  });

  it('rejects an empty filename', () => {
    expect(() => sanitizeAndValidateResumeFileName('')).toThrow(
      BadRequestException,
    );
  });

  it('rejects a filename over 255 characters', () => {
    const longName = `${'a'.repeat(252)}.pdf`; // 256 chars total
    expect(() => sanitizeAndValidateResumeFileName(longName)).toThrow(
      BadRequestException,
    );
  });
});
