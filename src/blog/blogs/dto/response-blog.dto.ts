import { ApiProperty } from '@nestjs/swagger';

import { BlogStatusEnum } from '@/blog/types';
import { BaseResponseDto } from '@/shared/dto';

export class BlogAuthorResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  staffId: string;

  @ApiProperty({ example: 'Jane' })
  firstName: string;

  @ApiProperty({ type: String, example: 'Smith', nullable: true })
  lastName: string | null;

  @ApiProperty({
    type: String,
    example: 'https://example.com/staff/jane-smith.jpg',
    nullable: true,
  })
  profileUrl: string | null;
}

export class BlogResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '0776f4c2-b2c7-4aee-9347-330d697d4d00' })
  blogId: string;

  @ApiProperty({ example: 'Supporting Students with Autism in the Classroom' })
  title: string;

  @ApiProperty({ example: 'supporting-students-with-autism-in-the-classroom' })
  slug: string;

  @ApiProperty({ example: '<p>Every student learns differently...</p>' })
  content: string;

  @ApiProperty({
    type: String,
    example: 'Practical strategies for inclusive classrooms.',
    nullable: true,
  })
  excerpt: string | null;

  @ApiProperty({
    type: String,
    example: 'https://example.com/images/autism-classroom.jpg',
    nullable: true,
  })
  featuredImage: string | null;

  @ApiProperty({
    type: String,
    example: 'Supporting Students with Autism | Every Special Child',
    nullable: true,
  })
  metaTitle: string | null;

  @ApiProperty({
    type: String,
    example:
      'Practical strategies teachers can use to support autistic students.',
    nullable: true,
  })
  metaDescription: string | null;

  @ApiProperty({
    type: String,
    example: 'autism, special education, inclusive classroom',
    nullable: true,
  })
  metaKeywords: string | null;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  authorId: string;

  @ApiProperty({ enum: BlogStatusEnum, example: BlogStatusEnum.PUBLISHED })
  status: BlogStatusEnum;

  @ApiProperty({
    type: Date,
    example: '2026-09-28T10:00:00.000Z',
    nullable: true,
  })
  publishedAt: Date | null;

  @ApiProperty({ type: BlogAuthorResponseDto })
  author: BlogAuthorResponseDto;

  @ApiProperty({ example: 12 })
  likeCount: number;

  @ApiProperty({ example: 4 })
  commentCount: number;
}
