import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogLikesModule } from '@/blog/blog-likes/blog-likes.module';
import { createTestingModule } from '@/shared/modules';
import { BlogLikesService } from './blog-likes.service';

describe('BlogLikesService', () => {
  let instance: BlogLikesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogLikesModule],
    });

    instance = module.get(BlogLikesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
