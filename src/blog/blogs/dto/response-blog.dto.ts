import { ApiProperty } from '@nestjs/swagger';

import { BlogStatusEnum } from '@/blog/types';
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

  @ApiProperty({ type: BlogAuthorResponseDto })
  author: BlogAuthorResponseDto;

  @ApiProperty({ example: 12 })
  likeCount: number;

  @ApiProperty({ example: 4 })
  commentCount: number;
}
