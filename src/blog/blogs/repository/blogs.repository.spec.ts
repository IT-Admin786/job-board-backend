import { getDataSourceToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DataSource } from 'typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import { FindBlogDto } from '@/blog/blogs/dto';
import { createTestingModule } from '@/shared/modules';
import { BlogRepository } from './blogs.repository';

describe('BlogRepository', () => {
  let instance: BlogRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogsModule],
    });

    instance = module.get(BlogRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
  });

  it('should allow archived as a valid status filter for admin blogs', async () => {
    const dto = plainToInstance(FindBlogDto, {
      status: 'archived',
      jobCategoryId: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });
});
