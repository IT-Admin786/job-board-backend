import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_attachments' })
export class JobAttachmentEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_attachment_id' })
  jobAttachmentId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  @NameColumn({ name: 'name', length: 255 })
  name: string;

  @Column({ name: 'attachment_url', type: 'text' })
  attachmentUrl: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.attachments,
    {
      nullable: true,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
