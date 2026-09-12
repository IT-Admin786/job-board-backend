import { BadRequestException } from '@nestjs/common';

// A DOCX file is a ZIP archive. We parse just enough of the ZIP End-Of-Central-
// Directory and Central Directory records (no external zip library) to reject
// malformed archives and zip-bomb-style payloads before anything unzips them.
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIRECTORY_SIGNATURE = 0x02014b50;
const EOCD_MIN_SIZE = 22;
const CENTRAL_DIRECTORY_HEADER_SIZE = 46;
const MAX_EOCD_COMMENT_LENGTH = 0xffff;
const MAX_ZIP_ENTRIES = 2000;
const MAX_SINGLE_ENTRY_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 100 * 1024 * 1024;
const MAX_COMPRESSION_RATIO = 300;

const INVALID_FORMAT_MESSAGE =
  'The uploaded file does not match its declared format.';
const UNSAFE_ARCHIVE_MESSAGE = 'The resume could not be safely processed.';

export function validateDocxStructure(buffer: Buffer): void {
  const eocdOffset = findEndOfCentralDirectory(buffer);
  if (eocdOffset === -1) {
    throw new BadRequestException(INVALID_FORMAT_MESSAGE);
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (
    totalEntries === 0 ||
    totalEntries > MAX_ZIP_ENTRIES ||
    centralDirectoryOffset >= buffer.length
  ) {
    throw new BadRequestException(INVALID_FORMAT_MESSAGE);
  }

  const entryNames = new Set<string>();
  let totalUncompressed = 0;
  let offset = centralDirectoryOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (offset + CENTRAL_DIRECTORY_HEADER_SIZE > buffer.length) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }

    if (buffer.readUInt32LE(offset) !== CENTRAL_DIRECTORY_SIGNATURE) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }

    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);

    const nameStart = offset + CENTRAL_DIRECTORY_HEADER_SIZE;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > buffer.length) {
      throw new BadRequestException(INVALID_FORMAT_MESSAGE);
    }
    entryNames.add(buffer.toString('utf-8', nameStart, nameEnd));

    if (uncompressedSize > MAX_SINGLE_ENTRY_UNCOMPRESSED_BYTES) {
      throw new BadRequestException(UNSAFE_ARCHIVE_MESSAGE);
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new BadRequestException(UNSAFE_ARCHIVE_MESSAGE);
    }

    if (
      compressedSize > 0 &&
      uncompressedSize / compressedSize > MAX_COMPRESSION_RATIO
    ) {
      throw new BadRequestException(UNSAFE_ARCHIVE_MESSAGE);
    }

    offset = nameEnd + extraLength + commentLength;
  }

  const isGenuineOfficeDocument =
    entryNames.has('[Content_Types].xml') &&
    Array.from(entryNames).some((name) => name.startsWith('word/'));

  if (!isGenuineOfficeDocument) {
    throw new BadRequestException(INVALID_FORMAT_MESSAGE);
  }
}

function findEndOfCentralDirectory(buffer: Buffer): number {
  const searchStart = Math.max(
    0,
    buffer.length - EOCD_MIN_SIZE - MAX_EOCD_COMMENT_LENGTH,
  );

  for (let i = buffer.length - EOCD_MIN_SIZE; i >= searchStart; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      return i;
    }
  }

  return -1;
}
