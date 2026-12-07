import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  VirtualColumn,
} from 'typeorm';

import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { JobEmploymentHistoryEntity } from '@/job/job-employment-histories/entity';
import { JobStatusEnum } from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { DistrictEntity } from '@/school/districts/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { SchoolLevelEnum, SchoolTypeEnum } from '@/shared/types';

@Entity({ schema: 'school', name: 'schools' })
@Index('IDX_SCHOOL_SCHOOLS_DELETED_AT', ['deletedAt'])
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

  // Open, non-deleted jobs of the school. Computed on read, not stored, and
  // only loaded when a query selects it.
  @VirtualColumn({
    type: 'int',
    select: false,
    query: (alias) =>
      `SELECT COUNT(*)::int FROM "job"."jobs" job WHERE job.school_id = ${alias}.school_id AND job.status = '${JobStatusEnum.OPEN}' AND job.deleted_at IS NULL`,
  })
  openJobsCount?: number;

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
}
