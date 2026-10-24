import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { JobLanguageEntity } from '@/job/entity/job-languages.entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { SchoolEntity } from '@/school/schools/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'jobs' })
@Index('IDX_JOBS_DELETED_AT', ['deletedAt'])
@Index('UQ_JOBS_SLUG', ['slug'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class JobEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_id' })
  jobId: string;

  @UuidColumn({ name: 'manager_id', nullable: true })
  managerId: string | null;

  @UuidColumn({ name: 'staff_manager_id', nullable: true })
  staffManagerId: string | null;

  @UuidColumn({ name: 'school_id', nullable: true })
  schoolId: string | null;

  @UuidColumn({ name: 'job_category_id' })
  jobCategoryId: string;

  @UuidColumn({ name: 'job_profile_id' })
  jobProfileId: string;

  @UuidColumn({ name: 'address_id', nullable: true })
  addressId: string | null;

  @Column({ name: 'title', type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'slug', type: 'varchar', length: 255 })
  slug: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'responsibilities', type: 'text', nullable: true })
  responsibilities: string | null;

  @Column({ name: 'requirements', type: 'text', nullable: true })
  requirements: string | null;

  @Column({ name: 'preferred_qualifications', type: 'text', nullable: true })
  preferredQualifications: string | null;

  @Column({ name: 'work_schedule', type: 'text', nullable: true })
  workSchedule: string | null;

  @Column({ name: 'benefits', type: 'text', nullable: true })
  benefits: string | null;

  @Column({ name: 'no_of_positions', type: 'int', nullable: true })
  noOfPositions: number | null;

  @Column({
    name: 'apply_from_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  applyFromUrl: string | null;

  @Column({
    name: 'location_type',
    type: 'enum',
    enum: JobLocationTypeEnum,
    nullable: true,
  })
  locationType: JobLocationTypeEnum | null;

  @Column({
    name: 'contract_type',
    type: 'enum',
    enum: JobContractTypeEnum,
    nullable: true,
  })
  contractType: JobContractTypeEnum | null;

  @Column({ name: 'min_pay', type: 'double precision', nullable: true })
  minPay: number | null;

  @Column({ name: 'max_pay', type: 'double precision', nullable: true })
  maxPay: number | null;

  @Column({
    name: 'show_pay_by',
    type: 'enum',
    enum: JobShowPayByEnum,
    nullable: true,
  })
  showPayBy: JobShowPayByEnum | null;

  @Column({ name: 'do_not_disclose_pay', type: 'boolean', nullable: true })
  doNotDisclosePay: boolean | null;

  @Column({
    name: 'payment_cycle',
    type: 'enum',
    enum: JobPayCycleEnum,
    nullable: true,
  })
  paymentCycle: JobPayCycleEnum | null;

  @Column({ name: 'urgently_needed', type: 'boolean', nullable: true })
  urgentlyNeeded: boolean | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: JobStatusEnum,
    default: JobStatusEnum.PENDING,
  })
  status: JobStatusEnum | null;

  @Column({ name: 'expected_hours', type: 'int', nullable: true })
  expectedHours: number | null;

  @Column({ name: 'posted_on', type: 'date', nullable: true })
  postedOn: Date | null;

  @Column({ name: 'expires_at', type: 'date', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'featured', type: 'boolean', default: false })
  featured: boolean;

  // Relations

  @ManyToOne(() => JobCategoryEntity, (category) => category.jobs, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_category_id' })
  category: JobCategoryEntity;

  @ManyToOne(() => JobProfileEntity, (profile) => profile.jobs, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'job_profile_id' })
  profile: JobProfileEntity | null;

  @ManyToOne(() => ContactEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'manager_id' })
  manager: ContactEntity;

  @ManyToOne(() => StaffEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'staff_manager_id' })
  staffManager: StaffEntity;

  @ManyToOne(() => AddressEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'address_id' })
  address: AddressEntity;

  @ManyToOne(() => SchoolEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'school_id' })
  school: SchoolEntity | null;

  @OneToMany(() => JobLanguageEntity, (language) => language.job, {
    nullable: true,
  })
  languages: JobLanguageEntity[];

  @OneToMany(() => JobApplicationEntity, (application) => application.job, {
    nullable: true,
  })
  applications: JobApplicationEntity[] | null;

  @OneToMany(
    () => JobScreeningQuestionEntity,
    (screeningQuestion) => screeningQuestion.job,
  )
  screeningQuestions: JobScreeningQuestionEntity[];
}
