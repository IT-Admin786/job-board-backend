import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { BlogsModule } from '@/blog/blogs/blogs.module';
import { env } from '@/env';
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
    AdminAuthModule,
    JwtModule.register({ secret: env.ADMIN_JWT_SECRET }),
    StaffsModule,
    BlogsModule,
  ],
  controllers: [BlogCommentsAdminController, BlogCommentsPublicController],
  providers: [BlogCommentsService, BlogCommentRepository],
  exports: [BlogCommentsService],
})
export class BlogCommentsModule {}
