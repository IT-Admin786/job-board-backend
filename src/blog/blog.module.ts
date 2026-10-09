import { Module } from '@nestjs/common';

import { BlogCommentsModule } from './blog-comments/blog-comments.module';
import { BlogTagsModule } from './blog-tags/blog-tags.module';
import { BlogsModule } from './blogs/blogs.module';
import { TagsModule } from './tags/tags.module';

@Module({
  imports: [BlogsModule, BlogCommentsModule, TagsModule, BlogTagsModule],
})
export class BlogModule {}
