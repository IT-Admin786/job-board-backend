import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { BlogMediaResponseDto } from '@/blog/blog-media/dto';
import { TagResponseDto } from '@/blog/tags/dto';
import { BlogStatusEnum } from '@/blog/types';
import { PublicJobCategoryResponseDto } from '@/job/job-categories/dto';
import { JobResponseOmitDto } from '@/job/jobs/dto';
import {
  DateField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class BlogAuthorResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  staffId: string;

  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ type: String, example: 'Smith', nullable: true })
  lastName: string | null;

  @UrlField({
    description: 'Profile URL of the contact',
    example: 'https://example.com/staff/jane-smith.jpg',
    optional: true,
  })
  profileUrl: string | null;
}

export class BlogTagResponseDto {
  @ApiProperty({ example: '7a1d3c5e-2b4f-4e6a-8c9d-0f1e2a3b4c5d' })
  blogTagId: string;

  @ApiProperty({ example: '0776f4c2-b2c7-4aee-9347-330d697d4d00' })
  blogId: string;

  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  tagId: string;

  @ApiProperty({
    type: TagResponseDto,
    nullable: true,
    description: 'null in the public detail when the tag is deactivated',
  })
  tag: TagResponseDto | null;
}

export class BlogCategoryResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  tagId: string;

  @ApiProperty({ example: 'Autism' })
  name: string;
}

export class JobCategoryCountResponseDto extends PublicJobCategoryResponseDto {
  @ApiProperty({
    description:
      'blogs in this job category matching the search/status filters, ' +
      'ignoring tagId, jobCategoryId and pagination',
    example: 8,
  })
  blogCount: number;
}

export class BlogResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '0776f4c2-b2c7-4aee-9347-330d697d4d00' })
  blogId: string;

  @StringField({
    description: 'blog title',
    example: 'Supporting Students with Autism in the Classroom',
  })
  title: string;

  @StringField({
    description: 'blog slug',
    example: 'supporting-students-with-autism-in-the-classroom',
  })
  slug: string;

  @StringField({
    description: 'blog content',
    example: '<p>Every student learns differently...</p>',
  })
  content: string;

  @StringField({
    description: 'blog excerpt',
    example: 'Practical strategies for inclusive classrooms.',
    optional: true,
  })
  excerpt: string | null;

  @UrlField({
    description: 'featured image url',
    example: 'https://example.com/images/autism-classroom.jpg',
    optional: true,
  })
  featuredImage: string | null;

  @StringField({
    description: 'meta title',
    example: 'Supporting Students with Autism | Every Special Child',
    optional: true,
  })
  metaTitle: string | null;

  @StringField({
    description: 'meta description',
    example:
      'Practical strategies teachers can use to support autistic students.',
    optional: true,
  })
  metaDescription: string | null;

  @StringField({
    description: 'meta keywords',
    example: 'autism, special education, inclusive classroom',
    optional: true,
  })
  metaKeywords: string | null;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  authorId: string;

  @ApiProperty({ enum: BlogStatusEnum, example: BlogStatusEnum.PUBLISHED })
  status: BlogStatusEnum;

  @DateField({
    description: 'published at',
    example: '2026-09-28T10:00:00.000Z',
    optional: true,
  })
  publishedAt: Date | null;

  @ApiProperty({
    example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
    nullable: true,
  })
  jobCategoryId: string | null;

  @ApiPropertyOptional({
    type: PublicJobCategoryResponseDto,
    nullable: true,
    description:
      'always set in the admin listing, which only returns blogs with a job category; null in the public listing and blog details when the blog has none',
  })
  jobCategory?: PublicJobCategoryResponseDto | null;

  @ApiProperty({ type: BlogAuthorResponseDto })
  author: BlogAuthorResponseDto;

  @ApiProperty({ example: 12 })
  likeCount: number;

  @ApiProperty({ example: 4 })
  commentCount: number;
}

// Listing items also carry the blog's categories (tags), sorted by name.
export class BlogListItemResponseDto extends BlogResponseDto {
  @ApiProperty({ type: [BlogCategoryResponseDto] })
  categories: BlogCategoryResponseDto[];
}

export class BlogListResponseDto {
  @ApiProperty({ type: [BlogListItemResponseDto] })
  blogs: BlogListItemResponseDto[];

  @ApiProperty({
    type: [JobCategoryCountResponseDto],
    description:
      'every active job category with its blog count, sorted by name',
  })
  jobCategoryCounts: JobCategoryCountResponseDto[];

  @ApiProperty({
    description: 'published blogs matching the filters, across all pages',
    example: 10,
  })
  total: number;
}

// Single-blog responses also carry the blog's content media and tags.
export class BlogDetailResponseDto extends BlogResponseDto {
  @ApiProperty({ type: [BlogMediaResponseDto] })
  blogMedia: BlogMediaResponseDto[];

  @ApiProperty({ type: [BlogTagResponseDto] })
  blogTags: BlogTagResponseDto[];
}

// The public blog detail also carries the latest jobs of the blog's job
// category.
export class BlogPublicDetailResponseDto extends BlogDetailResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  declare jobCategoryId: string;

  @ApiProperty({ type: PublicJobCategoryResponseDto })
  declare jobCategory: PublicJobCategoryResponseDto;

  @ApiProperty({
    type: [JobResponseOmitDto],
    description: "up to 10 newest jobs in the blog's job category",
  })
  latestJobs: JobResponseOmitDto[];
}
