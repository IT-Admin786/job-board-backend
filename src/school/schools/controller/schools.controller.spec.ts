import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';
import { SchoolRepository } from '@/school/schools/repository';
import { SchoolsService } from '@/school/schools/service';
import { createTestingModule } from '@/shared/modules';
import { SchoolsController } from './schools.controller';

describe('SchoolsController', () => {
  let controller: SchoolsController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolEntity],
      providers: [SchoolRepository, SchoolsService],
      controllers: [SchoolsController],
    });

    controller = module.get(SchoolsController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
