import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { JobApplicationEntity } from '@/job/job-application/entity/job-applications.entity';
import { TextColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_application_notes' })
@Index('IDX_JOB_APPLICATION_NOTES_DELETED_AT', ['deletedAt'])
@Index('IDX_JOB_APPLICATION_NOTES_JOB_APPLICATION_ID_CREATED_AT', [
  'jobApplicationId',
  'createdAt',
])
export class JobApplicationNoteEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_note_id' })
  jobApplicationNoteId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  @TextColumn({ name: 'note' })
  note: string;

  @Column({ name: 'created_by', type: 'uuid' })
  createdBy: string;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy: string | null;

  // Relations

  @ManyToOne(() => JobApplicationEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'created_by' })
  creator: ContactEntity;

  @ManyToOne(() => ContactEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'updated_by' })
  updater: ContactEntity | null;
}
