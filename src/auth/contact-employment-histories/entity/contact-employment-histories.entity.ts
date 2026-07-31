import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { SchoolEntity } from '@/school/entity/schools.entity';
import { BaseEmploymentHistoryEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'contact_employment_histories' })
@Index('IDX_CONTACT_EMPLOYMENT_HISTORIES_DELETED_AT', ['deletedAt'])
export class ContactEmploymentHistoryEntity extends BaseEmploymentHistoryEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_employment_history_id' })
  contactEmploymentHistoryId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.employmentHistories, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(
    () => SchoolEntity,
    (school) => school.contactEmploymentHistories,
    {
      onDelete: 'RESTRICT',
    },
  )
  @JoinColumn({ name: 'school_id' })
  school: SchoolEntity;
}
