import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentRepository } from './blog-comments.repository';

describe('BlogCommentRepository', () => {
  let repository: BlogCommentRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogCommentRepository,
        {
          provide: getRepositoryToken(BlogCommentEntity, 'postgres'),
          useValue: createMock<Repository<BlogCommentEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<BlogCommentRepository>(BlogCommentRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
