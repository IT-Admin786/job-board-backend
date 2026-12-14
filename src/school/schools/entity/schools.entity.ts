import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { JobEmploymentHistoryEntity } from '@/job/job-employment-histories/entity';
import { JobEntity } from '@/job/jobs/entity';
import { AddressEntity } from '@/school/addresses/entity';
import { DistrictEntity } from '@/school/districts/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import {
  SchoolGradeEnum,
  SchoolLevelEnum,
  SchoolSectorEnum,
  SchoolTypeEnum,
} from '@/shared/types';

@Entity({ schema: 'school', name: 'schools' })
@Index('IDX_SCHOOL_SCHOOLS_DELETED_AT', ['deletedAt'])
@Check('CHK_SCHOOL_SCHOOLS_GRADE_RANGE', '"lowest_grade" <= "highest_grade"')
export class SchoolEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'school_id' })
  schoolId: string;

  @Column({ name: 'district_id', type: 'uuid' })
  districtId: string;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'slug', type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column({ name: 'website', type: 'text', nullable: true })
  website: string | null;

  @Column({ name: 'logo_url', type: 'text', nullable: true })
  logoUrl: string | null;

  @Column({
    name: 'marketing_subscribed_at',
    type: 'timestamp',
    nullable: true,
  })
  marketingSubscribedAt: Date | null;

  @Column({
    name: 'contact_mobile',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  contactMobile: string | null;

  @Column('uuid', { name: 'address_id', nullable: true })
  addressId: string | null;

  // Set for schools staff add. null for ones an employer adds while posting a
  // job, which stay out of school searches until staff verify them.
  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt: Date | null;

  @UuidColumn({ name: 'created_by', nullable: true })
  createdBy: string | null;

  @Column({
    name: 'sector',
    type: 'enum',
    enum: SchoolSectorEnum,
    nullable: true,
  })
  sector: SchoolSectorEnum | null;

  @Column({ name: 'type', type: 'enum', enum: SchoolTypeEnum, nullable: true })
  type: SchoolTypeEnum | null;

  @Column({
    name: 'levels',
    type: 'enum',
    enum: SchoolLevelEnum,
    array: true,
    default: '{}',
  })
  levels: SchoolLevelEnum[];

  @Column({ name: 'student_count', type: 'int', nullable: true })
  studentCount: number | null;

  @Column({ name: 'cover_image_url', type: 'text', nullable: true })
  coverImageUrl: string | null;

  @Column({
    name: 'lowest_grade',
    type: 'enum',
    enum: SchoolGradeEnum,
    enumName: 'schools_grade_enum',
    nullable: true,
  })
  lowestGrade: SchoolGradeEnum | null;

  @Column({
    name: 'highest_grade',
    type: 'enum',
    enum: SchoolGradeEnum,
    enumName: 'schools_grade_enum',
    nullable: true,
  })
  highestGrade: SchoolGradeEnum | null;

  @Column({
    name: 'contact_email',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  contactEmail: string | null;

  @Column({ name: 'facebook_url', type: 'text', nullable: true })
  facebookUrl: string | null;

  @Column({ name: 'instagram_url', type: 'text', nullable: true })
  instagramUrl: string | null;

  @Column({ name: 'linkedin_url', type: 'text', nullable: true })
  linkedinUrl: string | null;

  @Column({ name: 'x_url', type: 'text', nullable: true })
  xUrl: string | null;

  @Column({ name: 'youtube_url', type: 'text', nullable: true })
  youtubeUrl: string | null;

  // Relations

  @ManyToOne(() => AddressEntity, (address) => address.schools, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'address_id' })
  address: AddressEntity;

  @ManyToOne(() => DistrictEntity, (district) => district.schools, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'district_id' })
  district: DistrictEntity;

  @OneToMany(
    () => ContactEmploymentHistoryEntity,
    (contactEmploymentHistory) => contactEmploymentHistory.school,
    {
      nullable: true,
    },
  )
  contactEmploymentHistories: ContactEmploymentHistoryEntity[] | null;

  @OneToMany(
    () => ContactEducationEntity,
    (contactEducation) => contactEducation.school,
    {
      nullable: true,
    },
  )
  contactEducations: ContactEducationEntity[] | null;

  @OneToMany(
    () => JobEmploymentHistoryEntity,
    (jobEmploymentHistory) => jobEmploymentHistory.school,
    {
      nullable: true,
    },
  )
  jobEmploymentHistories: JobEmploymentHistoryEntity[] | null;

  @OneToMany(() => JobEntity, (job) => job.school)
  jobs: JobEntity[];
}
