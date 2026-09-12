import { BadRequestException } from '@nestjs/common';

import {
  INVALID_IMAGE_FORMAT_MESSAGE as INVALID_FORMAT_MESSAGE,
  MAX_IMAGE_DIMENSION_PX,
  MAX_IMAGE_PIXELS,
  UNSAFE_IMAGE_MESSAGE,
} from '@/job/job-application/service/resume/resume-image-validation.constants';

// Reads just the JPEG header markers to find the frame's declared width/height
// (SOF marker) without decoding any pixel data, so a malicious file can never
// force a full image decode — this defends against decompression-bomb-style
// uploads (a tiny file declaring an enormous frame size).
const SOS_MARKER = 0xda; // Start of Scan — pixel data follows, no SOF found before it
const STANDALONE_MARKERS = new Set([
  0x01,
  ...Array.from({ length: 10 }, (_, i) => 0xd0 + i),
]); // TEM, RST0-7, SOI, EOI
const NON_SOF_MARKERS_IN_RANGE = new Set([0xc4, 0xc8, 0xcc]); // DHT, JPG, DAC — not SOF despite being in 0xC0-0xCF
const MAX_SEGMENTS_TO_SCAN = 10_000;

function isSofMarker(marker: number): boolean {
  return (
    marker >= 0xc0 && marker <= 0xcf && !NON_SOF_MARKERS_IN_RANGE.has(marker)
  );
}

/** Throws unless `buffer` is a well-formed JPEG with safe, bounded pixel dimensions. */
export function validateJpegDimensions(buffer: Buffer): void {
  if (buffer.length < 4 || buffer.readUInt16BE(0) !== 0xffd8) {
    throw new BadRequestException(INVALID_FORMAT_MESSAGE);
  }

  let offset = 2;
  let segmentsScanned = 0;

  while (offset < buffer.length) {
    if (segmentsScanned++ > MAX_SEGMENTS_TO_SCAN) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }

    if (buffer[offset] !== 0xff) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }
    const marker = buffer[offset + 1];

    if (STANDALONE_MARKERS.has(marker)) {
      offset += 2;
      continue;
    }

    if (marker === SOS_MARKER) {
      // Reached image data without ever seeing a SOF segment.
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }

    if (offset + 4 > buffer.length) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);

    if (isSofMarker(marker)) {
      if (offset + 9 > buffer.length) {
        throw new BadRequestException(INVALID_FORMAT_MESSAGE);
      }
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);

      if (
        width <= 0 ||
        height <= 0 ||
        width > MAX_IMAGE_DIMENSION_PX ||
        height > MAX_IMAGE_DIMENSION_PX ||
        width * height > MAX_IMAGE_PIXELS
      ) {
        throw new BadRequestException(UNSAFE_IMAGE_MESSAGE);
      }
      return;
    }

    offset += 2 + segmentLength;
  }

  throw new BadRequestException(INVALID_FORMAT_MESSAGE);
}
