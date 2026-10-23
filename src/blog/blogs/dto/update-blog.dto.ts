import { PartialType } from '@nestjs/swagger';

import { BooleanField } from '@/shared/decorators';
import { CreateBlogDto } from './create-blog.dto';

export class UpdateBlogDto extends PartialType(CreateBlogDto) {
  @BooleanField({
    description:
      'remove the featured image from the blog; cannot be sent together ' +
      'with featuredImage or featuredMediaId',
    example: true,
    optional: true,
  })
  removeFeaturedMedia?: boolean;

  @BooleanField({
    description:
      'remove all categories (tags) from the blog; multipart/form-data ' +
      'cannot send an empty tagIds list. Cannot be sent together with a ' +
      'non-empty tagIds',
    example: true,
    optional: true,
  })
  clearTags?: boolean;

  @BooleanField({
    description:
      'remove all content media from the blog; multipart/form-data cannot ' +
      'send an empty contentMediaIds list. Cannot be sent together with a ' +
      'non-empty contentMediaIds',
    example: true,
    optional: true,
  })
  clearContentMedia?: boolean;
}
