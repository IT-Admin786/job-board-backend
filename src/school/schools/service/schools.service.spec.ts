import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { SchoolEntity } from '@/school/schools/entity';
import { SchoolRepository } from '@/school/schools/repository';
import { createTestingModule } from '@/shared/modules';
import { SchoolsService } from './schools.service';

describe('SchoolsService', () => {
  let service: SchoolsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [SchoolEntity],
      providers: [SchoolRepository, SchoolsService],
    });

    service = module.get(SchoolsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
