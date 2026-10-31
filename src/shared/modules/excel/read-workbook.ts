import { join } from 'node:path';
import { UnprocessableEntityException } from '@nestjs/common';

import { EXCEL_READ_LIMITS } from '@/shared/constants';
import type { ExcelReadRequest, ExcelReadResult } from '@/shared/types';
import { runWorker } from './run-worker';

const WORKER_PATH = join(__dirname, 'read-workbook.worker.js');

// Reads every sheet of an .xlsx or .csv file in a worker thread, after
// checking an .xlsx can't expand beyond EXCEL_READ_LIMITS. Throws
// UnprocessableEntityException with a user-safe message when it can't.
export function readWorkbook(file: Buffer): Promise<ExcelReadResult> {
  // Copied into a standalone ArrayBuffer so it can be transferred to the
  // worker without copying again (multer's buffer may share a pool).
  const buffer = new Uint8Array(file).buffer;
  const request: ExcelReadRequest = { buffer, limits: EXCEL_READ_LIMITS };

  return runWorker<ExcelReadResult>(WORKER_PATH, {
    workerData: request,
    transferList: [buffer],
    timeoutMs: EXCEL_READ_LIMITS.timeoutMs,
    toError: (message) => new UnprocessableEntityException(message),
    timeoutMessage: 'Reading the file took too long. Try a smaller file.',
  });
}
