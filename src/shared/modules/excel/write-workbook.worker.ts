// Runs in a worker thread (see writeWorkbook): building the file is
// synchronous CPU work that would otherwise block the API.
// Only `import type` from '@/shared/*': the shared barrels load env.ts.
import { parentPort, workerData } from 'node:worker_threads';

import type { ExcelWorkerResponse, ExcelWriteRequest } from '@/shared/types';
import { buildWorkbook } from './build-workbook';

function reply(
  response: ExcelWorkerResponse<ArrayBuffer>,
  transfer: ArrayBuffer[] = [],
) {
  parentPort?.postMessage(response, transfer);
}

buildWorkbook(workerData as ExcelWriteRequest)
  .then((file) => {
    // Copied into a standalone ArrayBuffer, which is then moved (not
    // copied) to the main thread.
    const buffer = new Uint8Array(file).buffer;
    reply({ ok: true, result: buffer }, [buffer]);
  })
  .catch(() => {
    reply({ ok: false, message: 'The file could not be created.' });
  });
