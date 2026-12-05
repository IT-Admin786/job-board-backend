import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { JobApplicationEntity } from '@/job/job-application/entity/job-applications.entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

// Append-only: rows are written by JobApplicationActivitiesService.record
// and never updated or deleted through the API. created_at is the activity
// timestamp.
@Entity({ schema: 'job', name: 'job_application_activities_history' })
@Index('IDX_JOB_APPLICATION_ACTIVITIES_HISTORY_DELETED_AT', ['deletedAt'])
@Index('IDX_JOB_APP_ACTIVITIES_HISTORY_JOB_APP_ID_CREATED_AT', [
  'jobApplicationId',
  'createdAt',
])
export class JobApplicationActivityEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_activity_id' })
  jobApplicationActivityId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  @Column({
    name: 'activity_type',
    type: 'enum',
    enum: JobApplicationActivityTypeEnum,
  })
  activityType: JobApplicationActivityTypeEnum;

  // The status the application moved to: set on applied and status_changed
  // activities, null on the others.
  @Column({
    name: 'status',
    type: 'enum',
    enum: JobApplicationStatusEnum,
    nullable: true,
  })
  status: JobApplicationStatusEnum | null;

  @StringColumn({ name: 'description' })
  description: string;

  @Column({ name: 'performed_by', type: 'uuid', nullable: true })
  performedBy: string | null;

  // Relations

  @ManyToOne(() => JobApplicationEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'performed_by' })
  performer: ContactEntity | null;
}
