import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';
import { createTestingModule } from '@/shared/modules';
import { SchoolRepository } from './schools.repository';

describe('SchoolRepository', () => {
  let service: SchoolRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolEntity],
      providers: [SchoolRepository],
    });

    service = module.get(SchoolRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
