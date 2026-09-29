import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import { BlogLikeEntity } from './entity';
import { BlogLikeRepository } from './repository';
import { BlogLikesService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogLikeEntity], 'postgres'),
    BlogsModule,
  ],
  providers: [BlogLikesService, BlogLikeRepository],
  exports: [BlogLikesService],
})
export class BlogLikesModule {}
