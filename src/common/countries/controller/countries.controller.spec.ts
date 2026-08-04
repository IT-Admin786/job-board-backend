import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CountriesController } from '@/common/countries/controller';
import { CountryEntity } from '@/common/countries/entity';
import { CountryRepository } from '@/common/countries/repository';
import { CountriesService } from '@/common/countries/service';
import { createTestingModule } from '@/shared/modules';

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
