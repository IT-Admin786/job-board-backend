import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypeRepository } from '@/common/school-types/repository';
import { SchoolTypesService } from '@/common/school-types/service';
import { createTestingModule } from '@/shared/modules';
import { SchoolTypesController } from './school-types.controller';

describe('SchoolTypesController', () => {
  let controller: SchoolTypesController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolTypeEntity],
      controllers: [SchoolTypesController],
      providers: [SchoolTypeRepository, SchoolTypesService],
    });

    controller = module.get(SchoolTypesController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
