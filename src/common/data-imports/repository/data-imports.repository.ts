import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, LessThan, Not, Repository } from 'typeorm';

import { FindDataImportDto } from '@/common/data-imports/dto';
import { DataImportEntity } from '@/common/data-imports/entity';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class DataImportRepository {
  constructor(
    @InjectRepository(DataImportEntity, 'postgres')
    private readonly repository: Repository<DataImportEntity>,
  ) {}

  async findAll(dto: FindDataImportDto) {
    const queryBuilder = this.repository.createQueryBuilder('dataImport');

    if (dto.type) {
      queryBuilder.andWhere('dataImport.type = :type', { type: dto.type });
    }

    if (dto.status) {
      queryBuilder.andWhere('dataImport.status = :status', {
        status: dto.status,
      });
    }

    queryBuilder
      .addSelect(['dataImport.createdAt', 'dataImport.updatedAt'])
      .orderBy('dataImport.createdAt', 'DESC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  findById(dataImportId: string) {
    return this.repository
      .createQueryBuilder('dataImport')
      .addSelect([
        'dataImport.issues',
        'dataImport.createdAt',
        'dataImport.updatedAt',
      ])
      .where('dataImport.dataImportId = :dataImportId', { dataImportId })
      .getOne();
  }

  // A failed import of the same file doesn't count - it may be retried.
  findNotFailedByHash(fileHash: string) {
    return this.repository.findOne({
      where: { fileHash, status: Not(DataTransferStatusEnum.FAILED) },
    });
  }

  async create(dto: Partial<DataImportEntity>) {
    return this.repository.save(this.repository.create(dto));
  }

  async update(dataImportId: string, dto: Partial<DataImportEntity>) {
    await this.repository.update({ dataImportId }, dto);
  }

  // Imports waiting or running for longer than `staleAfterMs` were cut off
  // by a restart: their file only lived in that process's memory, and their
  // transaction was rolled back.
  async failStale(staleAfterMs: number, failureReason: string) {
    await this.repository.update(
      {
        status: In([
          DataTransferStatusEnum.PENDING,
          DataTransferStatusEnum.PROCESSING,
        ]),
        updatedAt: LessThan(new Date(Date.now() - staleAfterMs)),
      },
      {
        status: DataTransferStatusEnum.FAILED,
        failureReason,
        finishedAt: new Date(),
      },
    );
  }

  // Runs `work` in one transaction. Imports of one type are serialised
  // across every API instance with a transaction-scoped advisory lock, so
  // two files with overlapping rows can't both decide to create the same row.
  transaction<T>(
    type: DataTransferTypeEnum,
    work: (manager: EntityManager) => Promise<T>,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `data_imports:${type}`,
      ]);
      return work(manager);
    });
  }
}
