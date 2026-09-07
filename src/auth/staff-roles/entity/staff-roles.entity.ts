import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'staff_roles' })
@Index('IDX_STAFF_ROLES_DELETED_AT', ['deletedAt'])
export class StaffRoleEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'staff_role_id' })
  staffRoleId: string;

  @NameColumn({
    name: 'name',
    unique: true,
  })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'priority', type: 'integer', default: 0 })
  priority: number;

  @Column({ name: 'is_system_defined', type: 'bool', default: true })
  isSystemDefined: boolean;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @OneToMany(() => StaffEntity, (staff) => staff.staffRole)
  staffs: StaffEntity[];
}
