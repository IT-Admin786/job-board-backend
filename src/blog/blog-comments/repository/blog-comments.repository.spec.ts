import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogCommentsModule } from '@/blog/blog-comments/blog-comments.module';
import { createTestingModule } from '@/shared/modules';
import { BlogCommentRepository } from './blog-comments.repository';

describe('BlogCommentRepository', () => {
  let instance: BlogCommentRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogCommentsModule],
    });

    instance = module.get(BlogCommentRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
