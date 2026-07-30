import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { NameColumn } from '@/shared/decorators';
import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { RolePermissionEntity } from './role-permissions.entity';

@Entity({ schema: 'auth', name: 'roles' })
@Index('IDX_ROLES_DELETED_AT', ['deletedAt'])
export class RoleEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'role_id' })
  roleId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'priority', type: 'integer', default: 0 })
  priority: number;

  @Column({ name: 'is_system_defined', type: 'bool' })
  isSystemDefined: boolean;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @OneToMany(() => ContactEntity, (contact) => contact.role)
  contacts: ContactEntity[];

  @OneToMany(
    () => RolePermissionEntity,
    (rolePermission) => rolePermission.role,
  )
  rolePermissions: RolePermissionEntity[];
}
