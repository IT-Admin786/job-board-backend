import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoryRepository } from '@/job/job-categories/repository';
import { JobCategoriesService } from '@/job/job-categories/service';
import { createTestingModule } from '@/shared/modules';
import { JobCategoriesAdminController } from './job-categories.admin.controller';

describe('JobCategoriesAdminController', () => {
  let controller: JobCategoriesAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobCategoryEntity],
      controllers: [JobCategoriesAdminController],
      providers: [JobCategoryRepository, JobCategoriesService],
    });

    controller = module.get(JobCategoriesAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
