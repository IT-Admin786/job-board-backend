import { Unzip, UnzipInflate } from 'fflate';

import { CHUNK_SIZE, MACRO_PART, REQUIRED_PARTS } from '@/shared/constants';
import type { ExcelReadLimits } from '@/shared/types';

export class ExcelReadError extends Error {}

const notValid = () =>
  new ExcelReadError('The file is not a valid .xlsx file.');

// An .xlsx is a zip, and a small zip can expand to gigabytes. Every part is
// actually decompressed and its bytes counted, because the sizes a zip
// declares for itself can be forged.
export function assertSafeXlsx(file: Buffer, limits: ExcelReadLimits) {
  const parts = new Set<string>();
  let unzippedBytes = 0;
  let problem: ExcelReadError | null = null;

  const unzip = new Unzip((part) => {
    if (problem) return;

    parts.add(part.name);
    if (parts.size > limits.maxZipEntries) {
      problem = new ExcelReadError(
        `The file contains too many internal parts (${parts.size}).`,
      );
      return;
    }

    part.ondata = (error, data) => {
      if (error) {
        problem ??= notValid();
        return;
      }
      unzippedBytes += data.length;
      if (unzippedBytes > limits.maxUnzippedBytes) {
        problem ??= tooLarge(limits);
        part.terminate();
      }
    };
    // Throws for a compression method other than stored or deflate.
    part.start();
  });
  unzip.register(UnzipInflate);

  try {
    for (
      let offset = 0;
      offset < file.length && !problem;
      offset += CHUNK_SIZE
    ) {
      const chunk = file.subarray(offset, offset + CHUNK_SIZE);
      unzip.push(chunk, offset + CHUNK_SIZE >= file.length);
    }
  } catch {
    problem ??= notValid();
  }

  if (problem) throw problem;
  if (!REQUIRED_PARTS.every((part) => parts.has(part))) throw notValid();
  if (parts.has(MACRO_PART)) {
    throw new ExcelReadError(
      'Workbooks with macros are not accepted. Save the file as .xlsx.',
    );
  }
}

function tooLarge(limits: ExcelReadLimits) {
  const megabytes = Math.round(limits.maxUnzippedBytes / 1024 / 1024);
  return new ExcelReadError(
    `The file is too large once unzipped (limit ${megabytes} MB).`,
  );
}
