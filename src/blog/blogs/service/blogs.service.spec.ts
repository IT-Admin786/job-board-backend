import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { BlogMediaService } from '@/blog/blog-media/service';
import { BlogRepository } from '@/blog/blogs/repository';
import { TagsService } from '@/blog/tags/service';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobsService } from '@/job/jobs/service';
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
        { provide: JobsService, useValue: createMock<JobsService>() },
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
        { provide: JobsService, useValue: createMock<JobsService>() },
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
  const jobsService = { findLatestByJobCategory: jest.fn() };
  // Only the repository and jobs service are used by the detail methods.
  const service = new BlogsService(
    blogRepository as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    jobsService as never,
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
    expect(blogRepository.findDetailById).toHaveBeenCalledWith('blog-1');
    expect(result).not.toHaveProperty('tags');
    expect(result).not.toHaveProperty('categories');
  });

  it('returns the public detail blog with its latest jobs', async () => {
    const latestJobs = [{ jobId: 'job-1' }];
    blogRepository.findDetailBySlug.mockResolvedValue({
      ...blog,
      jobCategoryId: 'job-category-1',
    });
    jobsService.findLatestByJobCategory.mockResolvedValue(latestJobs);

    const result = await service.findPublishedDetailBySlug('blog-1');

    expect(result).toEqual({
      ...blog,
      jobCategoryId: 'job-category-1',
      latestJobs,
    });
    expect(jobsService.findLatestByJobCategory).toHaveBeenCalledWith(
      'job-category-1',
    );
  });

  it('rejects a missing public detail blog', async () => {
    blogRepository.findDetailBySlug.mockResolvedValue(null);

    await expect(service.findPublishedDetailBySlug('missing')).rejects.toThrow(
      'Blog not found',
    );
  });
});

describe('BlogsService admin listing job category', () => {
  const blogRepository = {
    findAll: jest.fn(),
    countByJobCategory: jest.fn(),
  };
  // Only the repository is used by findAll.
  const service = new BlogsService(
    blogRepository as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
  const jobCategory = { jobCategoryId: 'job-category-1', name: 'Teaching' };

  beforeEach(() => {
    blogRepository.countByJobCategory.mockResolvedValue([]);
  });

  it('keeps jobCategory unchanged when the blog has a valid category', async () => {
    const blog = {
      blogId: 'blog-1',
      jobCategoryId: 'job-category-1',
      jobCategory,
    };
    blogRepository.findAll.mockResolvedValue([[blog], 1]);

    const result = await service.findAll({});

    expect(result).toEqual({ data: [blog], total: 1, jobCategoryCounts: [] });
    expect(result.data[0]).toHaveProperty('jobCategory', jobCategory);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty object', {}],
  ])('omits jobCategory when it is %s', async (_, missingJobCategory) => {
    const blog = {
      blogId: 'blog-1',
      jobCategoryId: null,
      jobCategory: missingJobCategory,
    };
    blogRepository.findAll.mockResolvedValue([[blog], 1]);

    const result = await service.findAll({});

    expect(result.data[0]).not.toHaveProperty('jobCategory');
    expect(result.data[0]).toEqual({ blogId: 'blog-1', jobCategoryId: null });
  });
});
