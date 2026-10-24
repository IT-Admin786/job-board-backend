import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BlogTagEntity } from '@/blog/blog-tags/entity';
import { BlogTagRepository } from './blog-tags.repository';

describe('BlogTagRepository', () => {
  let repository: BlogTagRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogTagRepository,
        {
          provide: getRepositoryToken(BlogTagEntity, 'postgres'),
          useValue: createMock<Repository<BlogTagEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogTagRepository>(BlogTagRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
