import { Module } from '@nestjs/common';

import { BlogCommentsModule } from './blog-comments/blog-comments.module';
import { BlogsModule } from './blogs/blogs.module';

@Module({
  imports: [BlogsModule, BlogCommentsModule],
})
export class BlogModule {}
