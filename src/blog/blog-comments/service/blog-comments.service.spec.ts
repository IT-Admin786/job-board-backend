import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogCommentRepository } from '@/blog/blog-comments/repository';
import { BlogsService } from '@/blog/blogs/service';
import { BlogCommentsService } from './blog-comments.service';

describe('BlogCommentsService', () => {
  let service: BlogCommentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogCommentsService,
        {
          provide: BlogCommentRepository,
          useValue: createMock<BlogCommentRepository>(),
        },
        { provide: BlogsService, useValue: createMock<BlogsService>() },
      ],
    }).compile();

    service = module.get<BlogCommentsService>(BlogCommentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
