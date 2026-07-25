import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { CountriesService } from '@/common/countries/service';
import { createTestingModule } from '@/shared/modules';
import { CountryRepository } from '@/common/countries/repository';
import { CountryEntity } from '@/common/countries/entities';

describe('CountriesService', () => {
  let service: CountriesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CountryEntity],
      providers: [CountriesService, CountryRepository],
    });

    service = module.get<CountriesService>(CountriesService);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy(); // destroy the hanging datasource
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
