import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogTagsModule } from '@/blog/blog-tags/blog-tags.module';
import { createTestingModule } from '@/shared/modules';
import { BlogTagsService } from './blog-tags.service';

describe('BlogTagsService', () => {
  let instance: BlogTagsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogTagsModule],
    });

    instance = module.get(BlogTagsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
