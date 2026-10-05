import { PartialType } from '@nestjs/swagger';

import { UrlField } from '@/shared/decorators';
import { CreateBlogDto } from './create-blog.dto';

export class UpdateBlogDto extends PartialType(CreateBlogDto) {
  @UrlField({
    description: 'featured image url',
    example: 'https://example.com/images/autism-classroom.jpg',
    optional: true,
  })
  featuredImage?: string;
}
