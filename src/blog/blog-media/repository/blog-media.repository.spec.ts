import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogMediaModule } from '@/blog/blog-media/blog-media.module';
import { createTestingModule } from '@/shared/modules';
import { BlogMediaRepository } from './blog-media.repository';

describe('BlogMediaRepository', () => {
  let instance: BlogMediaRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogMediaModule],
    });

    instance = module.get(BlogMediaRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });
});
