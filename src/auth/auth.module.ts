import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEntity } from '@/auth/entity/contacts.entity';
import { RoleEntity } from '@/auth/entity/roles.entity';
import { RolePermissionEntity } from '@/auth/entity/role-permissions.entity';
import { MasterEntity } from '@/auth/entity/masters.entity';
import { ContactPermissionEntity } from '@/auth/entity/contact-permissions.entity';
import { ContactLanguageEntity } from '@/auth/entity/contact-languages.entity';
import { ContactEducationEntity } from '@/auth/entity/contact-educations.entity';
import { ContactReferenceEntity } from '@/auth/entity/contact-references.entity';
import { ContactEmploymentHistoryEntity } from '@/auth/entity/contact-employment-histories.entity';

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
export class AuthModule { }
