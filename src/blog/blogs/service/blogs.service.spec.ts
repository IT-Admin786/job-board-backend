import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import { createTestingModule } from '@/shared/modules';
import { BlogsService } from './blogs.service';

describe('BlogsService', () => {
  let instance: BlogsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      imports: [BlogsModule],
    });

    instance = module.get(BlogsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(instance).toBeDefined();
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

  it('returns the public detail blog without a job category', async () => {
    jobsService.findLatestByJobCategory.mockClear();
    blogRepository.findDetailBySlug.mockResolvedValue({
      ...blog,
      jobCategoryId: null,
    });

    const result = await service.findPublishedDetailBySlug('blog-1');

    expect(result).toEqual({ ...blog, jobCategoryId: null, latestJobs: [] });
    expect(jobsService.findLatestByJobCategory).not.toHaveBeenCalled();
  });

  it('rejects a missing public detail blog', async () => {
    blogRepository.findDetailBySlug.mockResolvedValue(null);

    await expect(service.findPublishedDetailBySlug('missing')).rejects.toThrow(
      'Blog not found',
    );
  });
});
