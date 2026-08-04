import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CityEntity } from '@/common/cities/entity';
import { CityRepository } from '@/common/cities/repository';
import { createTestingModule } from '@/shared/modules';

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
