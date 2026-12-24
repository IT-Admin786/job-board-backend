import { createHash } from 'node:crypto';
import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { DATA_IMPORT_LIMITS } from '@/common/data-imports/constants';
import { FindDataImportDto } from '@/common/data-imports/dto';
import { DataImportRepository } from '@/common/data-imports/repository';
import {
  DataImportContext,
  DataImporter,
  DataImportFile,
} from '@/common/data-imports/types';
import { XLSX_MIME_TYPE } from '@/shared/constants';
import { FileUploadService } from '@/shared/modules/file-upload';
import {
  DataTransferStatusEnum,
  DataTransferTypeEnum,
  FileUploadFolderEnum,
} from '@/shared/types';

const INTERRUPTED_MESSAGE =
  'The server restarted before this import finished, so nothing was saved. Upload the file again.';
const UNEXPECTED_MESSAGE =
  'The import failed because of an unexpected error, so nothing was saved. Try again, or contact support if it keeps failing.';

@Injectable()
export class DataImportsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DataImportsService.name);

  // Imports run one after another. The uploaded file only lives in memory
  // until its turn; it is never stored.
  private queue: Promise<void> = Promise.resolve();
  private queuedCount = 0;

  constructor(
    private readonly dataImportRepository: DataImportRepository,
    private readonly fileUploadService: FileUploadService,
  ) {}

  async onApplicationBootstrap() {
    await this.dataImportRepository.failStale(
      DATA_IMPORT_LIMITS.staleAfterMs,
      INTERRUPTED_MESSAGE,
    );
  }

  async findAll(dto: FindDataImportDto) {
    const [data, total] = await this.dataImportRepository.findAll(dto);
    return { data, total };
  }

  async findById(dataImportId: string) {
    const dataImport = await this.dataImportRepository.findById(dataImportId);

    if (dataImport === null) {
      throw new NotFoundException('Data import not found');
    }

    return dataImport;
  }

  // Records the upload and queues `importer` to process it. The import runs
  // in the background, so poll findById() for the result.
  async upload(
    type: DataTransferTypeEnum,
    file: Express.Multer.File,
    staffId: string,
    importer: DataImporter,
    context: DataImportContext,
  ) {
    const fileHash = createHash('sha256').update(file.buffer).digest('hex');

    const existing =
      await this.dataImportRepository.findNotFailedByHash(fileHash);
    if (existing !== null) {
      throw new ConflictException(
        `This file was already uploaded (import ${existing.dataImportId}, ${existing.status}).`,
      );
    }

    if (this.queuedCount >= DATA_IMPORT_LIMITS.maxQueuedImports) {
      throw new HttpException(
        'Too many imports are waiting. Try again once they have finished.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const dataImport = await this.dataImportRepository.create({
      type,
      fileName: file.originalname,
      fileHash,
      fileSize: file.size,
      status: DataTransferStatusEnum.PENDING,
      importedBy: staffId,
    });

    this.enqueue(dataImport.dataImportId, file.buffer, importer, context);

    return dataImport;
  }

  transaction<T>(
    type: DataTransferTypeEnum,
    work: (manager: EntityManager) => Promise<T>,
  ) {
    return this.dataImportRepository.transaction(type, work);
  }

  // ====== Helper functions ======

  // The queue must never reject: a rejected queue would skip every later
  // import and crash the process as an unhandled rejection. run() records
  // its own failures, so this catch is only a safety net.
  enqueue(
    dataImportId: string,
    file: Buffer,
    importer: DataImporter,
    context: DataImportContext,
  ) {
    this.queuedCount++;
    this.queue = this.queue
      .then(() => this.run(dataImportId, file, importer, context))
      .catch((error: unknown) => {
        this.logger.error(
          `Data import ${dataImportId} stopped unexpectedly: ${error instanceof Error ? error.stack : String(error)}`,
        );
      })
      .finally(() => {
        this.queuedCount--;
      });
  }

  // Never throws: every outcome is recorded on the import.
  async run(
    dataImportId: string,
    file: Buffer,
    importer: DataImporter,
    context: DataImportContext,
  ) {
    try {
      await this.dataImportRepository.update(dataImportId, {
        status: DataTransferStatusEnum.PROCESSING,
        startedAt: new Date(),
      });

      const { issues, importedFile, errorFile, ...result } =
        await importer.process(file, context);

      await this.dataImportRepository.update(dataImportId, {
        ...result,
        importedRows: importedFile?.rows ?? 0,
        importedFileUrl: await this.storeFile(
          dataImportId,
          'imported',
          importedFile,
        ),
        errorRows: errorFile?.rows ?? 0,
        errorFileUrl: await this.storeFile(dataImportId, 'errors', errorFile),
        issueCount: issues.length,
        issues: issues.slice(0, DATA_IMPORT_LIMITS.maxStoredIssues),
        status: DataTransferStatusEnum.COMPLETED,
        finishedAt: new Date(),
      });
    } catch (error) {
      await this.recordFailure(dataImportId, error);
    }
  }

  // Uploads a result file and returns its URL. The rows are saved by now,
  // so a file that can't be stored is logged and left out rather than
  // failing the import.
  async storeFile(
    dataImportId: string,
    name: 'imported' | 'errors',
    resultFile: DataImportFile | null,
  ) {
    if (resultFile === null) {
      return null;
    }

    try {
      const { fileUrl: url } = await this.fileUploadService.upload(
        {
          buffer: resultFile.file,
          originalname: `${dataImportId}-${name}.xlsx`,
          mimetype: XLSX_MIME_TYPE,
          size: resultFile.file.length,
        } as Express.Multer.File,
        FileUploadFolderEnum.DATA_IMPORTS,
      );
      return url;
    } catch (error) {
      this.logger.error(
        `The ${name} file of data import ${dataImportId} could not be stored: ${error instanceof Error ? error.stack : String(error)}`,
      );
      return null;
    }
  }

  // HttpException messages are written for users; anything else is a bug,
  // so it is logged and a generic message is shown instead.
  async recordFailure(dataImportId: string, error: unknown) {
    if (!(error instanceof HttpException)) {
      this.logger.error(
        `Data import ${dataImportId} failed: ${error instanceof Error ? error.stack : String(error)}`,
      );
    }

    await this.dataImportRepository
      .update(dataImportId, {
        status: DataTransferStatusEnum.FAILED,
        failureReason:
          error instanceof HttpException ? error.message : UNEXPECTED_MESSAGE,
        finishedAt: new Date(),
      })
      .catch((updateError: unknown) => {
        this.logger.error(
          `Could not record the failure of data import ${dataImportId}: ${String(updateError)}`,
        );
      });
  }
}
