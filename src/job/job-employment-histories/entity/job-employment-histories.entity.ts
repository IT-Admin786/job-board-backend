import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { SchoolEntity } from '@/school/schools/entity';
import { BaseEmploymentHistoryEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_employment_histories' })
@Index('IDX_JOB_EMPLOYMENT_HISTORIES_DELETED_AT', ['deletedAt'])
export class JobEmploymentHistoryEntity extends BaseEmploymentHistoryEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_employment_history_id' })
  jobEmploymentHistoryId: string;

  @Column('uuid', { name: 'job_application_id' })
  jobApplicationId: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.employmentHistories,
    {
      nullable: false,
      onDelete: 'CASCADE',
      orphanedRowAction: 'delete',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;

  @ManyToOne(() => SchoolEntity, (school) => school.jobEmploymentHistories, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'school_id' })
  school: SchoolEntity;
}
