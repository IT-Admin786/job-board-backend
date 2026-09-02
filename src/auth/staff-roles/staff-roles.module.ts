import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StaffRolesController } from './controller';
import { StaffRoleEntity } from './entity';
import { StaffRoleRepository } from './repository';
import { StaffRolesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([StaffRoleEntity], 'postgres')],
  controllers: [StaffRolesController],
  providers: [StaffRolesService, StaffRoleRepository],
  exports: [StaffRolesService],
})
export class StaffRolesModule {}
