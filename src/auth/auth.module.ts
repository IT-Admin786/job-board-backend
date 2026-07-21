import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEntity } from './entity/contacts.entity';
import { RoleEntity } from './entity/roles.entity';
import { RolePermissionEntity } from './entity/role-permissions.entity';
import { MasterEntity } from './entity/masters.entity';
import { ContactPermissionEntity } from './entity/contact-permissions.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ContactEntity,
      ContactPermissionEntity,
      RoleEntity,
      RolePermissionEntity,
      MasterEntity,
    ]),
  ],
})
export class AuthModule {}
