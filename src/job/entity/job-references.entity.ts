import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseReferencesEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_references' })
export class JobReferenceEntity extends BaseReferencesEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_reference_id' })
  jobReferenceId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.references,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
