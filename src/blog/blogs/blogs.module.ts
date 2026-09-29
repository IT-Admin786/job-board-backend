import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { BlogsAdminController, BlogsPublicController } from './controller';
import { BlogEntity } from './entity';
import { BlogRepository } from './repository';
import { BlogsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BlogEntity], 'postgres'),
    AdminAuthModule,
  ],
  controllers: [BlogsAdminController, BlogsPublicController],
  providers: [BlogsService, BlogRepository],
  exports: [BlogsService],
})
export class BlogsModule {}
