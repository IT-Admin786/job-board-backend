import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { BaseReferencesEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'contact_references' })
@Index('IDX_CONTACT_REFERENCE_DELETED_AT', ['deletedAt'])
@Index(['contactId', 'email'], { unique: true })
@Index(['contactId', 'mobile'], { unique: true })
export class ContactReferenceEntity extends BaseReferencesEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_reference_id' })
  contactReferenceId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.references, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
