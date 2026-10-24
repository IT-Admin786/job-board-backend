import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Repository } from 'typeorm';

import { FindBlogDto } from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogRepository } from './blogs.repository';

describe('BlogRepository', () => {
  let repository: BlogRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogRepository,
        {
          provide: getRepositoryToken(BlogEntity, 'postgres'),
          useValue: createMock<Repository<BlogEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogRepository>(BlogRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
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
