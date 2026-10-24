import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BlogMediaEntity } from '@/blog/blog-media/entity';
import { BlogMediaRepository } from './blog-media.repository';

describe('BlogMediaRepository', () => {
  let repository: BlogMediaRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogMediaRepository,
        {
          provide: getRepositoryToken(BlogMediaEntity, 'postgres'),
          useValue: createMock<Repository<BlogMediaEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogMediaRepository>(BlogMediaRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
