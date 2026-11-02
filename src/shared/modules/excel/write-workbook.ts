import { join } from 'node:path';
import { InternalServerErrorException } from '@nestjs/common';

import {
  EXCEL_DEFAULT_DATE_FORMAT,
  EXCEL_WRITE_LIMITS,
} from '@/shared/constants';
import type {
  ExcelTypeEnum,
  ExcelWriteRequest,
  ExcelWriteSheet,
} from '@/shared/types';
import { runWorker } from './run-worker';

const WORKER_PATH = join(__dirname, 'write-workbook.worker.js');

// Builds an .xlsx or .csv file from the prepared sheets in a worker thread.
export async function writeWorkbook(
  sheets: ExcelWriteSheet[],
  type: ExcelTypeEnum,
) {
  const request: ExcelWriteRequest = {
    type,
    sheets,
    dateFormat: EXCEL_DEFAULT_DATE_FORMAT,
  };

  const buffer = await runWorker<ArrayBuffer>(WORKER_PATH, {
    workerData: request,
    timeoutMs: EXCEL_WRITE_LIMITS.timeoutMs,
    toError: (message) => new InternalServerErrorException(message),
    timeoutMessage: 'Building the file took too long.',
  });

  return Buffer.from(buffer);
}
