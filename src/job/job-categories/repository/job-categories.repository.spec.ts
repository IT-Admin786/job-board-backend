import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobCategoryEntity } from '@/job/job-categories/entity';
import { createTestingModule } from '@/shared/modules';
import { JobCategoryRepository } from './job-categories.repository';

describe('JobCategoryRepository', () => {
  let service: JobCategoryRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobCategoryEntity],
      providers: [JobCategoryRepository],
    });

    service = module.get(JobCategoryRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
