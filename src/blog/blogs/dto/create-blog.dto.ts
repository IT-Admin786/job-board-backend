import { ArrayMaxSize, IsEnum, IsUUID, Length } from 'class-validator';

import { BLOG_SAVE_STATUSES, BlogStatusEnum } from '@/blog/types';
import {
  IsSlug,
  StringArrayField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateBlogDto {
  @StringField({
    description: 'blog title',
    example: 'Supporting Students with Autism in the Classroom',
  })
  @Length(2, 255)
  title: string;

  @StringField({
    description: 'blog slug, unique across all non-deleted blogs',
    example: 'supporting-students-with-autism-in-the-classroom',
  })
  @Length(2, 255)
  @IsSlug()
  slug: string;

  @StringField({
    description: 'blog content',
    example: '<p>Every student learns differently...</p>',
  })
  @Length(1)
  content: string;

  @StringField({
    description: 'short summary shown in blog listings',
    example: 'Practical strategies for inclusive classrooms.',
    optional: true,
  })
  excerpt?: string;

  @StringField({
    description: 'SEO meta title',
    example: 'Supporting Students with Autism | Every Special Child',
    optional: true,
  })
  @Length(1, 255)
  metaTitle?: string;

  @StringField({
    description: 'SEO meta description',
    example:
      'Practical strategies teachers can use to support autistic students.',
    optional: true,
  })
  metaDescription?: string;

  @StringField({
    description: 'SEO meta keywords, comma separated',
    example: 'autism, special education, inclusive classroom',
    optional: true,
  })
  metaKeywords?: string;

  @StringField({
    description: 'blog status, defaults to draft on create',
    example: BlogStatusEnum.DRAFT,
    optional: true,
  })
  @IsEnum(BLOG_SAVE_STATUSES)
  status?: BlogStatusEnum;

  @UuidField({
    description:
      'id of an existing image to use as the featured image; cannot be ' +
      'sent together with a featuredImage file',
    example: '9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40',
    optional: true,
  })
  featuredMediaId?: string;

  @UuidField({
    description:
      'id of the job category the blog belongs to; a newly assigned one ' +
      'must be active',
    example: '3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90',
    optional: true,
  })
  jobCategoryId?: string;

  @StringArrayField({
    description:
      'ids of existing media used in the blog content, in display order. ' +
      'On update this replaces the current content media; omit it to keep ' +
      'them, or send an empty list to remove them all',
    example: ['9b2f6c1e-4d3a-4f7b-8e2c-5a1d7c9e3b40'],
    optional: true,
  })
  @IsUUID(undefined, { each: true })
  @ArrayMaxSize(100)
  contentMediaIds?: string[];

  @StringArrayField({
    description:
      'ids of active categories (tags) for the blog. On update this ' +
      'replaces the current categories; omit it to keep them, or send an ' +
      'empty list to remove them all',
    example: ['3f1c2a8e-5b7d-4e2f-9a6c-1d8e4b7a2c90'],
    optional: true,
  })
  @IsUUID(undefined, { each: true })
  @ArrayMaxSize(100)
  tagIds?: string[];
}
