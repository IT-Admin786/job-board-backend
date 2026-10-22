import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MediaModule } from '@/blog/media/media.module';
import { FileUploadModule } from '@/shared/modules';
import { BlogMediaEntity } from './entity';
import { BlogMediaRepository } from './repository';
import { BlogMediaService } from './service';

// No controllers: a blog's media are assigned and removed through
// the blog create/update endpoints and returned with the blog detail.
@Module({
  imports: [
    TypeOrmModule.forFeature([BlogMediaEntity], 'postgres'),
    MediaModule,
    FileUploadModule,
  ],
  providers: [BlogMediaService, BlogMediaRepository],
  exports: [BlogMediaService],
})
export class BlogMediaModule {}
