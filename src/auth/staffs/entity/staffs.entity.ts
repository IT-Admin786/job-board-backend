import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { JobEntity } from '@/job/jobs/entity';
import { EmailColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'staffs' })
@Index('UQ_ACTIVE_STAFF_EMAIL', ['email'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('IDX_STAFFS_DELETED_AT', ['deletedAt'])
export class StaffEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'staff_id' })
  staffId: string;

  @Column('uuid', { name: 'staff_role_id' })
  staffRoleId: string;

  @NameColumn({ name: 'firstname' })
  firstName: string;

  @NameColumn({ name: 'lastname', nullable: true })
  lastName: string | null;

  @EmailColumn({ name: 'email' })
  email: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({ name: 'profile_url', type: 'text', nullable: true })
  profileUrl: string | null;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @ManyToOne(() => StaffRoleEntity, (staffRole) => staffRole.staffs, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'staff_role_id' })
  staffRole: StaffRoleEntity;

  @OneToMany(() => JobEntity, (job) => job.staffManager, {
    nullable: true,
  })
  jobs: JobEntity;
}
