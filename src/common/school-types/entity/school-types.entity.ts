import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'school_types' })
export class SchoolTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'school_type_id' })
  schoolTypeId: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  // Relations

  @OneToMany(
    () => ContactEducationEntity,
    (contactEducation) => contactEducation.school,
    { nullable: true },
  )
  contactEducations: ContactEducationEntity[] | null;
}
