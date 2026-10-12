import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BlogsModule } from '@/blog/blogs/blogs.module';
import {
  BlogCommentsAdminController,
  BlogCommentsPublicController,
} from './controller';
import { BlogCommentEntity } from './entity';
import { BlogCommentRepository } from './repository';
import { BlogCommentsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogCommentEntity], 'postgres'),
    BlogsModule,
  ],
  controllers: [BlogCommentsAdminController, BlogCommentsPublicController],
  providers: [BlogCommentsService, BlogCommentRepository],
  exports: [BlogCommentsService],
})
export class BlogCommentsModule {}
