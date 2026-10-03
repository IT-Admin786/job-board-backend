import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseEducationEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_educations' })
export class JobEducationEntity extends BaseEducationEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_education_id' })
  jobEducationId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.educations,
    {
      nullable: false,
      onDelete: 'CASCADE',
      orphanedRowAction: 'delete',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
