import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { BaseAddressEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'contact_addresses' })
@Index(['contactId', 'label'], {
  unique: true,
  where: `deleted_at IS NULL`,
})
@Index('IDX_CONTACT_ADDRESSES_DELETED_AT', ['deletedAt'])
export class ContactAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_address_id' })
  contactAddressId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.addresses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
