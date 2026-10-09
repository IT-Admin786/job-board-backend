import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { env } from '@/env';
import { TagsAdminController, TagsPublicController } from './controller';
import { TagEntity } from './entity';
import { TagRepository } from './repository';
import { TagsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TagEntity], 'postgres'),
    AdminAuthModule,
    JwtModule.register({ secret: env.ADMIN_JWT_SECRET }),
    StaffsModule,
  ],
  controllers: [TagsAdminController, TagsPublicController],
  providers: [TagsService, TagRepository],
  exports: [TagsService],
})
export class TagsModule {}
