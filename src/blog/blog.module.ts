import { Module } from '@nestjs/common';

import { BlogCommentsModule } from './blog-comments/blog-comments.module';
import { BlogLikesModule } from './blog-likes/blog-likes.module';
import { BlogsModule } from './blogs/blogs.module';

@Module({
  imports: [BlogsModule, BlogLikesModule, BlogCommentsModule],
})
export class BlogModule {}
