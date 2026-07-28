// import { ContactEducationEntity } from '@/auth/contact-education/entity';
import {
  BaseEntity,
  Column,
  Entity,
  // OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ schema: 'common', name: 'school_types' })
export class SchoolTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'school_type_id' })
  schoolTypeId: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  // @OneToMany(
  //   () => ContactEducationEntity,
  //   (contactEducation) => contactEducation.school,
  //   { nullable: true },
  // )
  // contactEducations: ContactEducationEntity[] | null;
}
