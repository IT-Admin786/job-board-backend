import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactPermissionEntity } from '@/auth/contact-permissions/entity';
import { RolePermissionEntity } from '@/auth/role-permissions/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'masters' })
@Index('IDX_MASTERS_DELETED_AT', ['deletedAt'])
export class MasterEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'master_id' })
  masterId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @OneToMany(
    () => RolePermissionEntity,
    (rolePermission) => rolePermission.master,
  )
  rolePermissions: RolePermissionEntity[];

  @OneToMany(
    () => ContactPermissionEntity,
    (contactPermission) => contactPermission.master,
  )
  contactPermissions: ContactPermissionEntity[];
}
