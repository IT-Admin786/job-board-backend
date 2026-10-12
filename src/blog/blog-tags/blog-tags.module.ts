import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import { TagsModule } from '@/blog/tags/tags.module';
import {
  BlogTagsAdminController,
  BlogTagsPublicController,
} from './controller';
import { BlogTagEntity } from './entity';
import { BlogTagRepository } from './repository';
import { BlogTagsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogTagEntity], 'postgres'),
    BlogsModule,
    TagsModule,
  ],
  controllers: [BlogTagsAdminController, BlogTagsPublicController],
  providers: [BlogTagsService, BlogTagRepository],
  exports: [BlogTagsService],
})
export class BlogTagsModule {}
