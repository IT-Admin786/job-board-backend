import { Length } from 'class-validator';

import { IsSlug, StringField, UrlField } from '@/shared/decorators';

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

  @UrlField({
    description: 'featured image url',
    example: 'https://example.com/images/autism-classroom.jpg',
    optional: true,
  })
  featuredImage?: string;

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
}
