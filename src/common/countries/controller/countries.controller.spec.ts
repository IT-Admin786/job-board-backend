import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { CountriesController } from '@/common/countries/controller';
import { CountriesService } from '@/common/countries/service';
import { createTestingModule } from '@/shared/modules';
import { CountryRepository } from '@/common/countries/repository';
import { CountryEntity } from '@/common/countries/entities';

describe('CountriesController', () => {
  let controller: CountriesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CountryEntity],
      providers: [CountriesService, CountryRepository],
      controllers: [CountriesController],
    });

    controller = module.get(CountriesController);

    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
