import { Module } from '@nestjs/common';

import { BlogCommentsModule } from './blog-comments/blog-comments.module';
import { BlogMediaModule } from './blog-media/blog-media.module';
import { BlogTagsModule } from './blog-tags/blog-tags.module';
import { BlogsModule } from './blogs/blogs.module';
import { MediaModule } from './media/media.module';
import { TagsModule } from './tags/tags.module';

@Module({
  imports: [
    BlogsModule,
    BlogCommentsModule,
    TagsModule,
    BlogTagsModule,
    MediaModule,
    BlogMediaModule,
  ],
})
export class BlogModule {}
