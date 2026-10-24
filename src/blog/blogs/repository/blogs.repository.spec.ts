import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogRepository } from './blogs.repository';

describe('BlogRepository', () => {
  it('should be defined', () => {
    expect(BlogRepository).toBeDefined();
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
