import { BadRequestException } from '@nestjs/common';

import { validateDocxStructure } from '@/job/job-application/service/resume/resume-docx-structure-validator.util';
import {
  buildFakeDocxZipBuffer,
  buildMinimalDocxBuffer,
} from '@/job/job-application/service/resume/resume-test.spec-helper';

describe('validateDocxStructure', () => {
  it('accepts a genuine, well-formed DOCX', () => {
    expect(() =>
      validateDocxStructure(buildMinimalDocxBuffer('hello')),
    ).not.toThrow();
  });

  it('rejects a buffer with no End-Of-Central-Directory record', () => {
    expect(() =>
      validateDocxStructure(Buffer.from('not a zip at all')),
    ).toThrow(BadRequestException);
  });

  it('rejects a zip that lacks Office document parts', () => {
    expect(() => validateDocxStructure(buildFakeDocxZipBuffer())).toThrow(
      BadRequestException,
    );
  });

  it('rejects a truncated buffer whose declared central directory offset is out of range', () => {
    const valid = buildMinimalDocxBuffer('hello');
    const truncated = valid.subarray(0, valid.length - 40);
    expect(() => validateDocxStructure(truncated)).toThrow(BadRequestException);
  });

  it('rejects an archive that declares an implausible single-entry uncompressed size (zip-bomb style)', () => {
    const valid = buildMinimalDocxBuffer('hello');
    const tampered = Buffer.from(valid);

    // Locate the EOCD, then the central directory, then patch the first
    // entry's declared uncompressed size (offset +24 in a central dir record)
    // to something absurd while leaving everything else untouched.
    const eocdOffset = tampered.length - 22;
    const centralDirectoryOffset = tampered.readUInt32LE(eocdOffset + 16);
    tampered.writeUInt32LE(0xffffffff, centralDirectoryOffset + 24);

    expect(() => validateDocxStructure(tampered)).toThrow(BadRequestException);
  });

  it('rejects an archive declaring an excessive compression ratio', () => {
    const valid = buildMinimalDocxBuffer('hello');
    const tampered = Buffer.from(valid);

    const eocdOffset = tampered.length - 22;
    const centralDirectoryOffset = tampered.readUInt32LE(eocdOffset + 16);
    // Keep compressed size tiny but claim a huge uncompressed size, well
    // under the single-entry cap but with a ratio far past MAX_COMPRESSION_RATIO.
    tampered.writeUInt32LE(1, centralDirectoryOffset + 20); // compressed size
    tampered.writeUInt32LE(10 * 1024 * 1024, centralDirectoryOffset + 24); // uncompressed size

    expect(() => validateDocxStructure(tampered)).toThrow(BadRequestException);
  });

  it('rejects an archive claiming more entries than exist (corrupted total-entries field)', () => {
    const valid = buildMinimalDocxBuffer('hello');
    const tampered = Buffer.from(valid);
    const eocdOffset = tampered.length - 22;
    tampered.writeUInt16LE(60000, eocdOffset + 10); // beyond MAX_ZIP_ENTRIES

    expect(() => validateDocxStructure(tampered)).toThrow(BadRequestException);
  });
});
