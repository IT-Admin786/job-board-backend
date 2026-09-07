import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypeRepository } from '@/common/school-types/repository';
import { createTestingModule } from '@/shared/modules';
import { SchoolTypesService } from './school-types.service';

describe('SchoolTypesService', () => {
  let service: SchoolTypesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolTypeEntity],
      providers: [SchoolTypesService, SchoolTypeRepository],
    });

    service = module.get(SchoolTypesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
