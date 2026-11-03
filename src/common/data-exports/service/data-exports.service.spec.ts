import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { StreamableFile, UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { DataExportEntity } from '@/common/data-exports/entity';
import { DataExportRepository } from '@/common/data-exports/repository';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';
import { DataExportsService } from './data-exports.service';

describe('DataExportsService', () => {
  let service: DataExportsService;
  let repository: DeepMocked<DataExportRepository>;

  const request = {
    type: DataTransferTypeEnum.CONTACTS,
    fileName: 'contacts-export.xlsx',
    filters: { search: 'priya' },
    staffId: 'staff-1',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataExportsService,
        {
          provide: DataExportRepository,
          useValue: createMock<DataExportRepository>(),
        },
      ],
    }).compile();

    service = module.get(DataExportsService);
    repository = module.get(DataExportRepository);
    repository.create.mockResolvedValue({
      dataExportId: 'export-1',
    } as DataExportEntity);
  });

  it('records a completed export and returns its file', async () => {
    const file = new StreamableFile(Buffer.from('xlsx'));

    await expect(
      service.download(request, () => Promise.resolve({ file, totalRows: 12 })),
    ).resolves.toBe(file);

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: DataTransferTypeEnum.CONTACTS,
        fileName: 'contacts-export.xlsx',
        filters: { search: 'priya' },
        status: DataTransferStatusEnum.PROCESSING,
        exportedBy: 'staff-1',
      }),
    );
    expect(repository.update).toHaveBeenCalledWith(
      'export-1',
      expect.objectContaining({
        status: DataTransferStatusEnum.COMPLETED,
        totalRows: 12,
      }),
    );
  });

  it('records the message of a failed export and rethrows', async () => {
    const error = new UnprocessableEntityException('Too many rows.');

    await expect(
      service.download(request, () => Promise.reject(error)),
    ).rejects.toBe(error);

    expect(repository.update).toHaveBeenCalledWith(
      'export-1',
      expect.objectContaining({
        status: DataTransferStatusEnum.FAILED,
        failureReason: 'Too many rows.',
      }),
    );
  });

  it('hides the details of an unexpected error', async () => {
    await expect(
      service.download(request, () => Promise.reject(new Error('db down'))),
    ).rejects.toThrow('db down');

    const [, update] = repository.update.mock.calls[0];
    expect(update.status).toBe(DataTransferStatusEnum.FAILED);
    expect(update.failureReason).not.toContain('db down');
  });
});
