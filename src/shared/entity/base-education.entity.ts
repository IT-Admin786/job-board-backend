import { Column } from 'typeorm';

import { EducationLevel } from '@/shared/types';
import { BaseEntity } from '@/shared/entity';

export class BaseEducationEntity extends BaseEntity {
  @Column({
    name: 'education_level',
    type: 'enum',
    enum: EducationLevel,
  })
  educationLevel: EducationLevel;

  @Column({ name: 'school_type', type: 'varchar', nullable: true })
  typeOfSchool: string | null;

  @Column('uuid', { name: 'school_type_id', nullable: true })
  typeOfSchoolId: string | null;

  @Column({ name: 'name_of_school', type: 'varchar' })
  nameOfSchool: string;

  @Column('uuid', { name: 'school_id', nullable: true })
  schoolId: string | null;

  @Column({ name: 'city', type: 'varchar', nullable: true })
  city: string | null;

  @Column({ name: 'state', type: 'varchar', nullable: true })
  state: string | null;

  @Column({ name: 'attended_from', type: 'date' })
  attendedFrom: Date;

  @Column({ name: 'attended_to', type: 'date', nullable: true })
  attendedTo: Date | null;

  @Column({ name: 'graduation_date', type: 'date', nullable: true })
  graduationDate: Date | null;

  @Column({ name: 'is_currently_persuing', type: 'bool', nullable: true })
  isCurrentlyPersuing: boolean | null;

  @Column({ name: 'degree', type: 'varchar' })
  degree: string;

  @Column({ name: 'major', type: 'varchar', nullable: true })
  major: string | null;

  @Column({ name: 'gpa', type: 'decimal' })
  gpa: string;

  @Column({
    name: 'semester_credit_hours_earned',
    type: 'decimal',
    nullable: true,
  })
  semesterCreditHoursEarned: string | null;
}
