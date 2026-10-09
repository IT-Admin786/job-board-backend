import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogTagsModule } from '@/blog/blog-tags/blog-tags.module';
import { createTestingModule } from '@/shared/modules';
import { BlogTagsAdminController } from './blog-tags-admin.controller';

describe('BlogTagsAdminController', () => {
  let instance: BlogTagsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogTagsModule],
    });

    instance = module.get(BlogTagsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
