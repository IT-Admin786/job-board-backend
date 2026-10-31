// Runs in a worker thread (see readWorkbook): unzipping and parsing are
// synchronous CPU work that would otherwise block the API for seconds.
// Only `import type` from '@/shared/*': the shared barrels load env.ts.
import { parentPort, workerData } from 'node:worker_threads';

import type {
  ExcelReadRequest,
  ExcelReadResult,
  ExcelWorkerResponse,
} from '@/shared/types';
import { ExcelReadError } from './assert-safe-xlsx';
import { parseWorkbook } from './parse-workbook';

function reply(response: ExcelWorkerResponse<ExcelReadResult>) {
  parentPort?.postMessage(response);
}

const { buffer, limits } = workerData as ExcelReadRequest;

parseWorkbook(Buffer.from(buffer), limits)
  .then((result) => reply({ ok: true, result }))
  .catch((error: unknown) => {
    // Only our own messages are safe to show; parser internals are not.
    const message =
      error instanceof ExcelReadError
        ? error.message
        : 'The file could not be read as an .xlsx or .csv file.';
    reply({ ok: false, message });
  });
