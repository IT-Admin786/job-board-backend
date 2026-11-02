import { Worker } from 'node:worker_threads';
import { HttpException } from '@nestjs/common';

import type { ExcelWorkerResponse } from '@/shared/types';

interface RunWorkerOptions {
  workerData: unknown;
  // ArrayBuffers in workerData to move to the worker instead of copying.
  transferList?: ArrayBuffer[];
  timeoutMs: number;
  // The error for a { ok: false } reply or a timeout; its message is shown
  // to users.
  toError: (message: string) => HttpException;
  timeoutMessage: string;
}

// Runs the compiled worker file at `path` and resolves with the result it
// posts back (see ExcelWorkerResponse). The worker is stopped once it has
// replied or after `timeoutMs`.
export function runWorker<Result>(
  path: string,
  options: RunWorkerOptions,
): Promise<Result> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path, {
      workerData: options.workerData,
      transferList: options.transferList,
    });

    const timer = setTimeout(() => {
      void worker.terminate();
      reject(options.toError(options.timeoutMessage));
    }, options.timeoutMs);

    worker.once('message', (response: ExcelWorkerResponse<Result>) => {
      clearTimeout(timer);
      void worker.terminate();

      if (response.ok) {
        resolve(response.result);
      } else {
        reject(options.toError(response.message));
      }
    });

    worker.once('error', (error: Error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}
