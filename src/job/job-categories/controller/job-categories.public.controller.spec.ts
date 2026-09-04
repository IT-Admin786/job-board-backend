import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoryRepository } from '@/job/job-categories/repository';
import { JobCategoriesService } from '@/job/job-categories/service';
import { createTestingModule } from '@/shared/modules';
import { JobCategoriesPublicController } from './job-categories.public.controller';

describe('JobCategoriesPublicController', () => {
  let controller: JobCategoriesPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobCategoryEntity],
      controllers: [JobCategoriesPublicController],
      providers: [JobCategoryRepository, JobCategoriesService],
    });

    controller = module.get(JobCategoriesPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
