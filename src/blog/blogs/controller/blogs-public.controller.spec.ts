import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import { createTestingModule } from '@/shared/modules';
import { BlogsPublicController } from './blogs-public.controller';

describe('BlogsPublicController', () => {
  let instance: BlogsPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogsModule],
    });

    instance = module.get(BlogsPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
