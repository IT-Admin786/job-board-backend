import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactsModule } from '@/auth/contacts/contacts.module';
import { ContactEducationEntity } from '@/auth/entity/contact-educations.entity';
import { ContactEmploymentHistoryEntity } from '@/auth/entity/contact-employment-histories.entity';
import { ContactLanguageEntity } from '@/auth/entity/contact-languages.entity';
import { ContactPermissionEntity } from '@/auth/entity/contact-permissions.entity';
import { ContactReferenceEntity } from '@/auth/entity/contact-references.entity';
import { MasterEntity } from '@/auth/entity/masters.entity';
import { RoleEntity } from '@/auth/entity/roles.entity';
import { RolePermissionEntity } from '@/auth/entity/role-permissions.entity';

@Module({
  imports: [
    ContactsModule,
    TypeOrmModule.forFeature(
      [
        ContactEducationEntity,
        ContactEmploymentHistoryEntity,
        ContactLanguageEntity,
        ContactPermissionEntity,
        ContactReferenceEntity,
        MasterEntity,
        RoleEntity,
        RolePermissionEntity,
      ],
      'postgres',
    ),
  ],
})
export class AuthModule {}
