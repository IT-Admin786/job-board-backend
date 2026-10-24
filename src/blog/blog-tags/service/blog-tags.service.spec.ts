import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogTagRepository } from '@/blog/blog-tags/repository';
import { BlogsService } from '@/blog/blogs/service';
import { TagsService } from '@/blog/tags/service';
import { BlogTagsService } from './blog-tags.service';

describe('BlogTagsService', () => {
  let service: BlogTagsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogTagsService,
        {
          provide: BlogTagRepository,
          useValue: createMock<BlogTagRepository>(),
        },
        { provide: BlogsService, useValue: createMock<BlogsService>() },
        { provide: TagsService, useValue: createMock<TagsService>() },
      ],
    }).compile();

    service = module.get<BlogTagsService>(BlogTagsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
