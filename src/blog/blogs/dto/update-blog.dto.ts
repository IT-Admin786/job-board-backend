import { PartialType } from '@nestjs/swagger';

import { BooleanField } from '@/shared/decorators';
import { CreateBlogDto } from './create-blog.dto';

export class UpdateBlogDto extends PartialType(CreateBlogDto) {
  @BooleanField({
    description:
      'remove the featured image from the blog, keeping it in the media ' +
      'library; cannot be sent together with featuredImage or featuredMediaId',
    example: true,
    optional: true,
  })
  removeFeaturedMedia?: boolean;
}
