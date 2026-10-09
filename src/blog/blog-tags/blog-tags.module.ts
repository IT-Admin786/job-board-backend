import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { BlogsModule } from '@/blog/blogs/blogs.module';
import { TagsModule } from '@/blog/tags/tags.module';
import { env } from '@/env';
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
    AdminAuthModule,
    JwtModule.register({ secret: env.ADMIN_JWT_SECRET }),
    StaffsModule,
    BlogsModule,
    TagsModule,
  ],
  controllers: [BlogTagsAdminController, BlogTagsPublicController],
  providers: [BlogTagsService, BlogTagRepository],
  exports: [BlogTagsService],
})
export class BlogTagsModule {}
