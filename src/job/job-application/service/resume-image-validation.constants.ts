// Shared between the per-format (JPEG/PNG) dimension validators, so both
// enforce the same decompression-bomb bounds and the same safe error
// messages.
export const MAX_IMAGE_DIMENSION_PX = 10_000;
export const MAX_IMAGE_PIXELS = 40_000_000; // ~40 megapixels

export const INVALID_IMAGE_FORMAT_MESSAGE =
  'The uploaded file does not match its declared format.';
export const UNSAFE_IMAGE_MESSAGE = 'The resume could not be safely processed.';
