import { HttpException, Injectable, Logger } from '@nestjs/common';
import type { StreamableFile } from '@nestjs/common';

import { DataExportRepository } from '@/common/data-exports/repository';
import {
  DataExportRequest,
  DataExportResult,
} from '@/common/data-exports/types';
import { DataTransferStatusEnum } from '@/shared/types';

const UNEXPECTED_MESSAGE =
  'The export failed because of an unexpected error. Try again, or contact support if it keeps failing.';

@Injectable()
export class DataExportsService {
  private readonly logger = new Logger(DataExportsService.name);

  constructor(private readonly dataExportRepository: DataExportRepository) {}

  // Builds the file with `build` while it is downloaded, and records the
  // export (the file itself is never stored).
  async download(
    { type, fileName, filters, staffId }: DataExportRequest,
    build: () => Promise<DataExportResult>,
  ): Promise<StreamableFile> {
    const { dataExportId } = await this.dataExportRepository.create({
      type,
      fileName,
      filters: { ...filters },
      status: DataTransferStatusEnum.PROCESSING,
      exportedBy: staffId,
      startedAt: new Date(),
    });

    try {
      const { file, totalRows } = await build();

      await this.dataExportRepository.update(dataExportId, {
        status: DataTransferStatusEnum.COMPLETED,
        totalRows,
        finishedAt: new Date(),
      });

      return file;
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logger.error(`Export ${dataExportId} failed`, error);
      }

      await this.dataExportRepository.update(dataExportId, {
        status: DataTransferStatusEnum.FAILED,
        failureReason:
          error instanceof HttpException ? error.message : UNEXPECTED_MESSAGE,
        finishedAt: new Date(),
      });

      throw error;
    }
  }
}
