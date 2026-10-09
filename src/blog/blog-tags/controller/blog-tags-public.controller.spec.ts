import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogTagsModule } from '@/blog/blog-tags/blog-tags.module';
import { createTestingModule } from '@/shared/modules';
import { BlogTagsPublicController } from './blog-tags-public.controller';

describe('BlogTagsPublicController', () => {
  let instance: BlogTagsPublicController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogTagsModule],
    });

    instance = module.get(BlogTagsPublicController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
