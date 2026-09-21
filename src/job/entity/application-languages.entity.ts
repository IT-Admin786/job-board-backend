import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseLanguageEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'application_languages' })
export class ApplicationLanguageEntity extends BaseLanguageEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'application_language_id' })
  applicationLanguageId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.languages,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity[];
}
