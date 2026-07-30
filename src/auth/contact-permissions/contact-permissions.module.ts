import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactPermissionEntity } from '@/auth/contact-permissions/entity';
import { ContactPermissionsController } from './controller';
import { ContactPermissionsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactPermissionEntity], 'postgres')],
  controllers: [ContactPermissionsController],
  providers: [ContactPermissionsService],
  exports: [ContactPermissionsService],
})
export class ContactPermissionsModule {}
