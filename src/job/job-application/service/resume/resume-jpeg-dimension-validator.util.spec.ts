import { readFileSync } from 'fs';
import { join } from 'path';
import { BadRequestException } from '@nestjs/common';

import { validateJpegDimensions } from '@/job/job-application/service/resume/resume-jpeg-dimension-validator.util';

const FIXTURES_DIR = join(__dirname, '__fixtures__');

function buildFakeSofSegment(width: number, height: number): Buffer {
  const segment = Buffer.alloc(19);
  segment.writeUInt16BE(0xffd8, 0); // SOI
  segment.writeUInt16BE(0xffc0, 2); // SOF0
  segment.writeUInt16BE(11, 4); // segment length (excludes the FFC0 marker itself)
  segment.writeUInt8(8, 6); // precision
  segment.writeUInt16BE(height, 7);
  segment.writeUInt16BE(width, 9);
  segment.writeUInt8(1, 11); // 1 component
  segment.writeUInt8(1, 12); // component id
  segment.writeUInt8(0x22, 13); // sampling factors
  segment.writeUInt8(0, 14); // quant table id
  return segment.subarray(0, 15);
}

describe('validateJpegDimensions', () => {
  it('accepts a genuine, well-formed JPEG', () => {
    const buffer = readFileSync(
      join(FIXTURES_DIR, 'synthetic-resume-complete.jpg'),
    );
    expect(() => validateJpegDimensions(buffer)).not.toThrow();
  });

  it('accepts a plausible declared frame size', () => {
    expect(() =>
      validateJpegDimensions(buildFakeSofSegment(1920, 1080)),
    ).not.toThrow();
  });

  it('rejects a buffer that does not start with the JPEG SOI signature', () => {
    expect(() =>
      validateJpegDimensions(Buffer.from('not a jpeg at all')),
    ).toThrow(BadRequestException);
  });

  it('rejects a truncated buffer with no SOF marker', () => {
    expect(() => validateJpegDimensions(Buffer.from([0xff, 0xd8]))).toThrow(
      BadRequestException,
    );
  });

  it('rejects an implausibly large declared width/height (decompression-bomb style)', () => {
    expect(() =>
      validateJpegDimensions(buildFakeSofSegment(60000, 60000)),
    ).toThrow(BadRequestException);
  });

  it('rejects a declared pixel count over the megapixel cap even with in-range dimensions', () => {
    // 9000 x 9000 = 81M pixels, each dimension under the 10,000px cap but
    // well past the 40-megapixel total-pixel cap.
    expect(() =>
      validateJpegDimensions(buildFakeSofSegment(9000, 9000)),
    ).toThrow(BadRequestException);
  });

  it('rejects a zero-sized declared frame', () => {
    expect(() => validateJpegDimensions(buildFakeSofSegment(0, 0))).toThrow(
      BadRequestException,
    );
  });

  it('rejects a buffer that reaches image scan data before declaring a frame size', () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]);
    expect(() => validateJpegDimensions(buffer)).toThrow(BadRequestException);
  });
});
