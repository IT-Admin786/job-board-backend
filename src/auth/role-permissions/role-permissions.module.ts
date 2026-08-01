import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RolePermissionsController } from './controller';
import { RolePermissionEntity } from './entity';
import { RolePermissionsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([RolePermissionEntity], 'postgres')],
  controllers: [RolePermissionsController],
  providers: [RolePermissionsService],
  exports: [RolePermissionsService],
})
export class RolePermissionsModule {}
