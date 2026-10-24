import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogMediaService } from '@/blog/blog-media/service';
import { BlogRepository } from '@/blog/blogs/repository';
import { TagsService } from '@/blog/tags/service';
import { JobCategoriesService } from '@/job/job-categories/service';
import { BlogRevalidationService } from './blog-revalidation.service';
import { BlogsService } from './blogs.service';

describe('BlogsService', () => {
  let service: BlogsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlogsService,
        { provide: BlogRepository, useValue: createMock<BlogRepository>() },
        { provide: BlogMediaService, useValue: createMock<BlogMediaService>() },
        {
          provide: BlogRevalidationService,
          useValue: createMock<BlogRevalidationService>(),
        },
        { provide: TagsService, useValue: createMock<TagsService>() },
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
      ],
    }).compile();

    service = module.get<BlogsService>(BlogsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('BlogsService detail tags', () => {
  const blogRepository = {
    findDetailById: jest.fn(),
    findDetailBySlug: jest.fn(),
  };
  // Only the repository is used by the detail methods.
  const service = new BlogsService(
    blogRepository as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
  const blog = {
    blogId: 'blog-1',
    blogTags: [
      {
        blogTagId: 'blog-tag-1',
        blogId: 'blog-1',
        tagId: 'tag-1',
        tag: { tagId: 'tag-1', name: 'Autism' },
      },
    ],
  };

  it('returns the admin detail blog as is, with its blogTags', async () => {
    blogRepository.findDetailById.mockResolvedValue(blog);

    const result = await service.findDetailById('blog-1');

    expect(result).toBe(blog);
    expect(result).not.toHaveProperty('tags');
    expect(result).not.toHaveProperty('categories');
  });

  it('returns the public detail blog as is, with its blogTags', async () => {
    blogRepository.findDetailBySlug.mockResolvedValue(blog);

    const result = await service.findPublishedDetailBySlug('blog-1');

    expect(result).toBe(blog);
  });
});
