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
  const blogTags = [
    { tag: { tagId: 'tag-b', name: 'Behaviour' } },
    { tag: { tagId: 'tag-a', name: 'Autism' } },
  ];
  const expectedTags = [
    { tagId: 'tag-a', name: 'Autism' },
    { tagId: 'tag-b', name: 'Behaviour' },
  ];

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

  it('returns blog tags as tags, not categories, in the admin detail', async () => {
    blogRepository.findDetailById.mockResolvedValue({
      blogId: 'blog-1',
      jobCategoryId: 'job-category-1',
      blogTags,
    });

    const blog = await service.findDetailById('blog-1');

    expect(blog.tags).toEqual(expectedTags);
    expect(blog).not.toHaveProperty('categories');
    expect(blog).not.toHaveProperty('blogTags');
    expect(blog.jobCategoryId).toBe('job-category-1');
  });

  it('returns blog tags as tags, not categories, in the public detail', async () => {
    blogRepository.findDetailBySlug.mockResolvedValue({
      blogId: 'blog-1',
      blogTags,
    });

    const blog = await service.findPublishedDetailBySlug('blog-1');

    expect(blog.tags).toEqual(expectedTags);
    expect(blog).not.toHaveProperty('categories');
  });

  it('returns an empty tags list when the blog has no tags', async () => {
    blogRepository.findDetailById.mockResolvedValue({
      blogId: 'blog-1',
      blogTags: [],
    });

    const blog = await service.findDetailById('blog-1');

    expect(blog.tags).toEqual([]);
  });
});
