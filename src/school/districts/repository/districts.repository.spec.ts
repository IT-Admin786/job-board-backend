import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictEntity } from '@/school/districts/entity';
import { createTestingModule } from '@/shared/modules';
import { DistrictRepository } from './districts.repository';

describe('DistrictRepository', () => {
  let service: DistrictRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      providers: [DistrictRepository],
      entities: [DistrictEntity],
    });

    service = module.get(DistrictRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
