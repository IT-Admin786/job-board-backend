import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolTypeEntity } from '@/common/school-types/entity';
import { createTestingModule } from '@/shared/modules';
import { SchoolTypeRepository } from './school-types.repository';

describe('SchoolTypeRepository Integration Test', () => {
  let service: SchoolTypeRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolTypeEntity],
      providers: [SchoolTypeRepository],
    });

    service = module.get(SchoolTypeRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
