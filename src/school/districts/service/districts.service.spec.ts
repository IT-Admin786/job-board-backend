import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictEntity } from '@/school/districts/entity';
import { DistrictRepository } from '@/school/districts/repository';
import { createTestingModule } from '@/shared/modules';
import { DistrictsService } from './districts.service';

describe('DistrictsService', () => {
  let service: DistrictsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [DistrictEntity],
      providers: [DistrictRepository, DistrictsService],
    });

    service = module.get<DistrictsService>(DistrictsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
