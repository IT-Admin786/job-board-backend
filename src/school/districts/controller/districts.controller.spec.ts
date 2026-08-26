import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { DistrictEntity } from '@/school/districts/entity';
import { DistrictRepository } from '@/school/districts/repository';
import { DistrictsService } from '@/school/districts/service';
import { createTestingModule } from '@/shared/modules';
import { DistrictsController } from './districts.controller';

describe('DistrictsController', () => {
  let controller: DistrictsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [DistrictEntity],
      providers: [DistrictsService, DistrictRepository],
      controllers: [DistrictsController],
    });

    controller = module.get(DistrictsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
