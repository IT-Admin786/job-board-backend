import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BlogMediaModule } from '@/blog/blog-media/blog-media.module';
import { BlogsAdminController, BlogsPublicController } from './controller';
import { BlogEntity } from './entity';
import { BlogRepository } from './repository';
import { BlogsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogEntity], 'postgres'),
    BlogMediaModule,
  ],
  controllers: [BlogsAdminController, BlogsPublicController],
  providers: [BlogsService, BlogRepository],
  exports: [BlogsService],
})
export class BlogsModule {}
