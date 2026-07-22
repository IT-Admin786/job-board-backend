import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { RoleEntity } from './roles.entity';
import { MasterEntity } from './masters.entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'role_permissions' })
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

  @ManyToOne(() => RoleEntity, (role) => role.rolePermissions)
  role: RoleEntity;

  @ManyToOne(() => MasterEntity, (master) => master.rolePermissions)
  master: MasterEntity;
}
