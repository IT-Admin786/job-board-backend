import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEntity } from '@/auth/entity/contacts.entity';
import { RoleEntity } from '@/auth/entity/roles.entity';
import { RolePermissionEntity } from '@/auth/entity/role-permissions.entity';
import { MasterEntity } from '@/auth/entity/masters.entity';
import { ContactEmploymentHistoryEntity } from '@/auth/entity/contact-employment-histories.entity';
import { ContactPermissionEntity } from './entity/contact-permissions.entity';
import { ContactEducationEntity } from './entity/contact-educations.entity';
import { ContactLanguageEntity } from './entity/contact-languages.entity';
import { ContactReferenceEntity } from './entity/contact-references.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        ContactEntity,
        ContactPermissionEntity,
        RoleEntity,
        RolePermissionEntity,
        MasterEntity,
        ContactEducationEntity,
        ContactLanguageEntity,
        ContactReferenceEntity,
        ContactEmploymentHistoryEntity,
      ],
      'postgres',
    ),
  ],
})
export class AuthModule {}
