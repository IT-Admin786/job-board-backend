import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { MasterEntity } from '@/common/masters/entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'role_permissions' })
@Index('IDX_ROLE_PERMISSION_DELETED_AT', ['deletedAt'])
export class RolePermissionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'role_permission_id' })
  rolePermissionId: string;

  @Column('uuid', { name: 'role_id' })
  roleId: string;

  @Column('uuid', { name: 'master_id' })
  masterId: string;

  @Column({ name: 'can_view', type: 'bool' })
  canView: boolean;

  @Column({ name: 'can_add', type: 'bool' })
  canAdd: boolean;

  @Column({ name: 'can_edit', type: 'bool' })
  canEdit: boolean;

  @Column({ name: 'can_delete', type: 'bool' })
  canDelete: boolean;

  @ManyToOne(() => RoleEntity, (role) => role.rolePermissions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @ManyToOne(() => MasterEntity, (master) => master.rolePermissions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'master_id' })
  master: MasterEntity;
}
