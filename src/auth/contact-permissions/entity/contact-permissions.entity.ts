import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { MasterEntity } from '@/auth/entity/masters.entity';

@Entity({ schema: 'auth', name: 'contact_permissions' })
@Index('IDX_CONTACT_CONTACT_PERMISSION_DELETED_AT', ['deletedAt'])
@Index(['contactId', 'masterId'], {
  unique: true,
})
export class ContactPermissionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_permission_id' })
  contactPermissionId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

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

  @ManyToOne(() => ContactEntity, (contact) => contact.contactPermissions)
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => MasterEntity, (master) => master.contactPermissions)
  @JoinColumn({ name: 'master_id' })
  master: MasterEntity;
}
