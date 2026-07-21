import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { MasterEntity } from './masters.entity';
import { ContactEntity } from './contacts.entity';

@Entity({ schema: 'auth', name: 'contact_permissions' })
export class ContactPermissionEntity {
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
  contact: ContactEntity;

  @ManyToOne(() => MasterEntity, (master) => master.contactPermissions)
  master: MasterEntity;
}
