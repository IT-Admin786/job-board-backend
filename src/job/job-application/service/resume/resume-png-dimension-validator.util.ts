import { BadRequestException } from '@nestjs/common';

import {
  INVALID_IMAGE_FORMAT_MESSAGE,
  MAX_IMAGE_DIMENSION_PX,
  MAX_IMAGE_PIXELS,
  UNSAFE_IMAGE_MESSAGE,
} from '@/job/job-application/service/resume/resume-image-validation.constants';

// PNG stores width/height in plaintext at a fixed offset — the IHDR chunk is
// always the very first chunk, immediately after the 8-byte PNG signature —
// so we can read the declared dimensions without decoding any pixel data.
// This defends against decompression-bomb-style uploads (a tiny file
// declaring an enormous frame size).
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const IHDR_CHUNK_TYPE_OFFSET = 12;
const IHDR_WIDTH_OFFSET = 16;
const IHDR_HEIGHT_OFFSET = 20;
const MIN_LENGTH_FOR_IHDR = 24; // signature (8) + length (4) + type (4) + width (4) + height (4)

/** Throws unless `buffer` is a well-formed PNG with safe, bounded pixel dimensions. */
export function validatePngDimensions(buffer: Buffer): void {
  if (
    buffer.length < MIN_LENGTH_FOR_IHDR ||
    !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
  ) {
    throw new BadRequestException(INVALID_IMAGE_FORMAT_MESSAGE);
  }

  const chunkType = buffer.toString(
    'ascii',
    IHDR_CHUNK_TYPE_OFFSET,
    IHDR_CHUNK_TYPE_OFFSET + 4,
  );
  if (chunkType !== 'IHDR') {
    throw new BadRequestException(INVALID_IMAGE_FORMAT_MESSAGE);
  }

  const width = buffer.readUInt32BE(IHDR_WIDTH_OFFSET);
  const height = buffer.readUInt32BE(IHDR_HEIGHT_OFFSET);

  if (
    width <= 0 ||
    height <= 0 ||
    width > MAX_IMAGE_DIMENSION_PX ||
    height > MAX_IMAGE_DIMENSION_PX ||
    width * height > MAX_IMAGE_PIXELS
  ) {
    throw new BadRequestException(UNSAFE_IMAGE_MESSAGE);
  }
}
