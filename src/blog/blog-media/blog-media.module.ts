import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MediaModule } from '@/blog/media/media.module';
import { BlogMediaEntity } from './entity';
import { BlogMediaRepository } from './repository';
import { BlogMediaService } from './service';

// No controllers: a blog's media are assigned, removed and reordered through
// the blog create/update endpoints and returned with the blog detail.
@Module({
  imports: [
    TypeOrmModule.forFeature([BlogMediaEntity], 'postgres'),
    MediaModule,
  ],
  providers: [BlogMediaService, BlogMediaRepository],
  exports: [BlogMediaService],
})
export class BlogMediaModule {}
