import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { DATA_IMPORT_LIMITS } from '@/common/data-imports/constants';
import { DataImportEntity } from '@/common/data-imports/entity';
import { DataImportRepository } from '@/common/data-imports/repository';
import { DataImporter, DataImportIssue } from '@/common/data-imports/types';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';
import { DataImportsService } from './data-imports.service';

function file(content = 'xlsx bytes') {
  const buffer = Buffer.from(content);
  return createMock<Express.Multer.File>({
    buffer,
    size: buffer.length,
    originalname: 'contacts.xlsx',
  });
}

describe('DataImportsService', () => {
  let service: DataImportsService;
  let repository: DeepMocked<DataImportRepository>;
  const importer = {
    process: jest.fn<ReturnType<DataImporter['process']>, [Buffer]>(),
  };

  const upload = (content?: string) =>
    service.upload(
      DataTransferTypeEnum.CONTACTS,
      file(content),
      'staff-1',
      importer,
    );

  // Waits for the imports queued by upload().
  const importsFinished = () =>
    (service as unknown as { queue: Promise<void> }).queue;

  const finalUpdate = () => repository.update.mock.calls.at(-1)?.[1];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataImportsService,
        {
          provide: DataImportRepository,
          useValue: createMock<DataImportRepository>(),
        },
      ],
    }).compile();

    service = module.get(DataImportsService);
    repository = module.get(DataImportRepository);

    importer.process.mockReset();
    repository.findNotFailedByHash.mockResolvedValue(null);
    repository.create.mockImplementation((dto) =>
      Promise.resolve({ ...dto, dataImportId: 'import-1' } as DataImportEntity),
    );
  });

  it('records the upload as pending and records the result when done', async () => {
    const issue: DataImportIssue = { sheet: 'Emails', row: 2, message: 'bad' };
    importer.process.mockResolvedValue({
      totalRows: 2,
      issues: [issue],
      summary: { contacts: { created: 2 } },
    });

    const dataImport = await upload();
    await importsFinished();

    expect(dataImport).toMatchObject({
      type: DataTransferTypeEnum.CONTACTS,
      status: DataTransferStatusEnum.PENDING,
      fileName: 'contacts.xlsx',
      importedBy: 'staff-1',
    });
    expect(finalUpdate()).toMatchObject({
      totalRows: 2,
      issueCount: 1,
      issues: [issue],
      summary: { contacts: { created: 2 } },
      status: DataTransferStatusEnum.COMPLETED,
    });
  });

  it('stores only the first issues but counts them all', async () => {
    const issues = Array.from(
      { length: DATA_IMPORT_LIMITS.maxStoredIssues + 1 },
      (_, row) => ({ sheet: 'Contacts', row, message: 'bad' }),
    );
    importer.process.mockResolvedValue({ totalRows: 0, issues, summary: {} });

    await upload();
    await importsFinished();

    expect(finalUpdate()?.issueCount).toBe(issues.length);
    expect(finalUpdate()?.issues).toHaveLength(
      DATA_IMPORT_LIMITS.maxStoredIssues,
    );
  });

  it('rejects a file that was already uploaded', async () => {
    repository.findNotFailedByHash.mockResolvedValue({
      dataImportId: 'import-0',
      status: DataTransferStatusEnum.COMPLETED,
    } as DataImportEntity);

    await expect(upload()).rejects.toThrow(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects uploads while too many imports are waiting', async () => {
    importer.process.mockReturnValue(new Promise(() => {}));

    for (let i = 0; i < DATA_IMPORT_LIMITS.maxQueuedImports; i++) {
      await upload(`file ${i}`);
    }

    await expect(upload('one more')).rejects.toThrow(
      'Too many imports are waiting.',
    );
  });

  it('records the message of a rejected file as the failure reason', async () => {
    importer.process.mockRejectedValue(
      new UnprocessableEntityException('The file has no Contacts sheet.'),
    );

    await upload();
    await importsFinished();

    expect(finalUpdate()).toMatchObject({
      status: DataTransferStatusEnum.FAILED,
      failureReason: 'The file has no Contacts sheet.',
    });
  });

  it('keeps processing the queue after an import throws', async () => {
    jest.spyOn(service, 'run').mockRejectedValueOnce(new Error('boom'));
    importer.process.mockResolvedValue({
      totalRows: 1,
      issues: [],
      summary: {},
    });

    await upload('first file');
    await upload('second file');
    await importsFinished();

    expect(importer.process).toHaveBeenCalledTimes(1);
    expect(finalUpdate()).toMatchObject({
      status: DataTransferStatusEnum.COMPLETED,
    });
    expect((service as unknown as { queuedCount: number }).queuedCount).toBe(0);
  });

  it('hides the message of an unexpected error', async () => {
    importer.process.mockRejectedValue(new Error('connection reset'));

    await upload();
    await importsFinished();

    expect(finalUpdate()).toMatchObject({
      status: DataTransferStatusEnum.FAILED,
      failureReason: expect.stringContaining('unexpected error') as string,
    });
  });
});
