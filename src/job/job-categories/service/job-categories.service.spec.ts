import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoryRepository } from '@/job/job-categories/repository';
import { createTestingModule } from '@/shared/modules';
import { JobCategoriesService } from './job-categories.service';

describe('JobCategoriesService', () => {
  let service: JobCategoriesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobCategoryEntity],
      providers: [JobCategoryRepository, JobCategoriesService],
    });

    service = module.get(JobCategoriesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
