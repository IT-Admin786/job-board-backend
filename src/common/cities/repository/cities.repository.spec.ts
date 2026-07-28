import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { CityRepository } from '@/common/cities/repository';
import { createTestingModule } from '@/shared/modules';
import { CityEntity } from '@/common/cities/entities';

describe('CityRepository Integration Test', () => {
  let service: CityRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CityEntity],
      providers: [CityRepository],
    });

    service = module.get(CityRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
