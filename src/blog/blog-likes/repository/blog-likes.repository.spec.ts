import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogLikesModule } from '@/blog/blog-likes/blog-likes.module';
import { createTestingModule } from '@/shared/modules';
import { BlogLikeRepository } from './blog-likes.repository';

describe('BlogLikeRepository', () => {
  let instance: BlogLikeRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogLikesModule],
    });

    instance = module.get(BlogLikeRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
