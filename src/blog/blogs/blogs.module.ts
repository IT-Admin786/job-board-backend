import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BlogMediaModule } from '@/blog/blog-media/blog-media.module';
import { TagsModule } from '@/blog/tags/tags.module';
import { JobCategoriesModule } from '@/job/job-categories/job-categories.module';
import { JobsModule } from '@/job/jobs/jobs.module';
import { BlogsAdminController, BlogsPublicController } from './controller';
import { BlogEntity } from './entity';
import { BlogRepository } from './repository';
import { BlogRevalidationService, BlogsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogEntity], 'postgres'),
    BlogMediaModule,
    TagsModule,
    JobCategoriesModule,
    JobsModule,
  ],
  controllers: [BlogsAdminController, BlogsPublicController],
  providers: [BlogsService, BlogRevalidationService, BlogRepository],
  exports: [BlogsService],
})
export class BlogsModule {}
