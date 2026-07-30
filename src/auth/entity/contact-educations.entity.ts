import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEducationEntity } from '@/shared/entity';
import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
// import { SchoolEntity } from '@/school/entity/schools.entity';
// import { SchoolTypeEntity } from '@/common/entity/school-type.entity';

@Entity({ schema: 'auth', name: 'contact_educations' })
@Index('IDX_CONTACT_EDUCATION_DELETED_AT', ['deletedAt'])
@Index('UQ_CONTACT_CURRENTLY_WORKING', ['contactId'], {
  unique: true,
  where: 'is_currently_persuing = true',
})
export class ContactEducationEntity extends BaseEducationEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_education_id' })
  contactEducationId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  @ManyToOne(() => ContactEntity, (contact) => contact.educations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  // @ManyToOne(() => SchoolEntity, (school) => school.contactEducations, {
  //   onDelete: 'SET NULL',
  // })
  // @JoinColumn({ name: 'school_id' })
  // school: SchoolEntity;
  //
  // @ManyToOne(
  //   () => SchoolTypeEntity,
  //   (schoolType) => schoolType.contactEducations,
  //   { onDelete: 'SET NULL' },
  // )
  // @JoinColumn({ name: 'school_type_id' })
  // schoolType: SchoolTypeEntity;
}
