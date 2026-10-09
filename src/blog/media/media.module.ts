import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminAuthModule } from '@/admin-auth/admin-auth.module';
import { StaffsModule } from '@/auth/staffs/staffs.module';
import { env } from '@/env';
import { FileUploadModule } from '@/shared/modules';
import { MediaAdminController } from './controller';
import { MediaEntity } from './entity';
import { MediaRepository } from './repository';
import { MediaService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MediaEntity], 'postgres'),
    AdminAuthModule,
    JwtModule.register({ secret: env.ADMIN_JWT_SECRET }),
    StaffsModule,
    FileUploadModule,
  ],
  controllers: [MediaAdminController],
  providers: [MediaService, MediaRepository],
  exports: [MediaService],
})
export class MediaModule {}
