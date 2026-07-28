import { DataSource } from 'typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';

import { CitiesController } from '@/common/cities/controller';
import { CitiesService } from '@/common/cities/service';
import { createTestingModule } from '@/shared/modules';
import { CityEntity } from '@/common/cities/entities';
import { CityRepository } from '@/common/cities/repository';

describe('CitiesController', () => {
  let controller: CitiesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [CityEntity],
      controllers: [CitiesController],
      providers: [CitiesService, CityRepository],
    });

    controller = module.get(CitiesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
