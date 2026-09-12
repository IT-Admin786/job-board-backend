import { readFileSync } from 'fs';
import { join } from 'path';
import { BadRequestException } from '@nestjs/common';

import { validatePngDimensions } from '@/job/job-application/service/resume/resume-png-dimension-validator.util';

const FIXTURES_DIR = join(__dirname, '__fixtures__');

function buildFakePngHeader(width: number, height: number): Buffer {
  const header = Buffer.alloc(24);
  header.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); // signature
  header.writeUInt32BE(13, 8); // IHDR chunk data length
  header.write('IHDR', 12, 'ascii');
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}

describe('validatePngDimensions', () => {
  it('accepts a genuine, well-formed PNG', () => {
    const buffer = readFileSync(
      join(FIXTURES_DIR, 'synthetic-resume-complete.png'),
    );
    expect(() => validatePngDimensions(buffer)).not.toThrow();
  });

  it('accepts a plausible declared frame size', () => {
    expect(() =>
      validatePngDimensions(buildFakePngHeader(1920, 1080)),
    ).not.toThrow();
  });

  it('rejects a buffer that does not start with the PNG signature', () => {
    expect(() =>
      validatePngDimensions(Buffer.from('not a png at all')),
    ).toThrow(BadRequestException);
  });

  it('rejects a truncated buffer with no IHDR chunk', () => {
    const signatureOnly = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(() => validatePngDimensions(signatureOnly)).toThrow(
      BadRequestException,
    );
  });

  it('rejects a buffer whose first chunk is not IHDR', () => {
    const buffer = buildFakePngHeader(100, 100);
    buffer.write('IDAT', 12, 'ascii');
    expect(() => validatePngDimensions(buffer)).toThrow(BadRequestException);
  });

  it('rejects an implausibly large declared width/height (decompression-bomb style)', () => {
    expect(() =>
      validatePngDimensions(buildFakePngHeader(60000, 60000)),
    ).toThrow(BadRequestException);
  });

  it('rejects a declared pixel count over the megapixel cap even with in-range dimensions', () => {
    expect(() => validatePngDimensions(buildFakePngHeader(9000, 9000))).toThrow(
      BadRequestException,
    );
  });

  it('rejects a zero-sized declared frame', () => {
    expect(() => validatePngDimensions(buildFakePngHeader(0, 0))).toThrow(
      BadRequestException,
    );
  });
});
