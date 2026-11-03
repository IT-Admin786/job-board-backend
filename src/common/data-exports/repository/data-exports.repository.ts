import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DataExportEntity } from '@/common/data-exports/entity';

@Injectable()
export class DataExportRepository {
  constructor(
    @InjectRepository(DataExportEntity, 'postgres')
    private readonly repository: Repository<DataExportEntity>,
  ) {}

  create(dto: Partial<DataExportEntity>) {
    return this.repository.save(this.repository.create(dto));
  }

  async update(
    dataExportId: string,
    dto: Partial<Omit<DataExportEntity, 'filters' | 'exporter'>>,
  ) {
    await this.repository.update({ dataExportId }, dto);
  }
}
