import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { BlogMediaRoleEnum, BlogStatusEnum, MediaTypeEnum } from '@/blog/types';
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

export class BlogMediaFileResponseDto {
  @ApiProperty({ example: '9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40' })
  mediaId: string;

  @ApiProperty({
    example: 'https://example.com/uploads/blogs/media/autism-classroom.jpg',
  })
  fileUrl: string;

  @ApiProperty({ enum: MediaTypeEnum, example: MediaTypeEnum.IMAGE })
  mediaType: MediaTypeEnum;

  @ApiProperty({ type: String, example: 'image/jpeg', nullable: true })
  mimeType: string | null;

  @ApiProperty({
    type: String,
    example: 'Teacher reading with a student in a classroom',
    nullable: true,
  })
  altText: string | null;
}

export class BlogMediaResponseDto {
  @ApiProperty({ example: '5e8a1f2c-7b3d-4c9e-a6f1-2d4b8c7e9a01' })
  blogMediaId: string;

  @ApiProperty({ enum: BlogMediaRoleEnum, example: BlogMediaRoleEnum.CONTENT })
  mediaRole: BlogMediaRoleEnum;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ type: BlogMediaFileResponseDto })
  media: BlogMediaFileResponseDto;
}

export class BlogCategoryResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  tagId: string;

  @ApiProperty({ example: 'Autism' })
  name: string;
}

export class JobCategoryCountResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  jobCategoryId: string;

  @ApiProperty({ example: 'Special Education' })
  name: string;

  @ApiProperty({
    description:
      'blogs in this job category matching the search/status filters, ' +
      'ignoring tagId, jobCategoryId and pagination',
    example: 8,
  })
  blogCount: number;
}

export class BlogJobCategoryResponseDto {
  @ApiProperty({ example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90' })
  jobCategoryId: string;

  @ApiProperty({ example: 'Special Education' })
  name: string;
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
    type: BlogJobCategoryResponseDto,
    nullable: true,
    description: 'included in listings; null when the blog has no job category',
  })
  jobCategory?: BlogJobCategoryResponseDto | null;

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
  categoryCounts: JobCategoryCountResponseDto[];
}

// Single-blog responses also carry the blog's media: the featured media
// first, then content media in display order.
export class BlogDetailResponseDto extends BlogResponseDto {
  @ApiProperty({ type: [BlogMediaResponseDto] })
  blogMedia: BlogMediaResponseDto[];
}

// The public detail also carries the blog's active categories (tags),
// sorted by name.
export class BlogPublicDetailResponseDto extends BlogDetailResponseDto {
  @ApiProperty({ type: [BlogCategoryResponseDto] })
  categories: BlogCategoryResponseDto[];
}
