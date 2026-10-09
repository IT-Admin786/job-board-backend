import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { BlogMediaModule } from '@/blog/blog-media/blog-media.module';
import { env } from '@/env';
import { BlogsAdminController, BlogsPublicController } from './controller';
import { BlogEntity } from './entity';
import { BlogRepository } from './repository';
import { BlogsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogEntity], 'postgres'),
    AdminAuthModule,
    JwtModule.register({ secret: env.ADMIN_JWT_SECRET }),
    StaffsModule,
    BlogMediaModule,
  ],
  controllers: [BlogsAdminController, BlogsPublicController],
  providers: [BlogsService, BlogRepository],
  exports: [BlogsService],
})
export class BlogsModule {}
