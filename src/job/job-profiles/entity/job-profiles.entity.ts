import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobEntity } from '@/job/jobs/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_profiles' })
@Index('IDX_JOB_PROFILES_DELETED_AT', ['deletedAt'])
export class JobProfileEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_profile_id' })
  jobProfileId: string;

  @NameColumn({ name: 'name', unique: true })
  name: string;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(() => JobProfileTemplateEntity, (template) => template.profile)
  templates: JobProfileTemplateEntity[];

  @OneToMany(() => JobEntity, (job) => job.profile)
  jobs: JobEntity[];

  @OneToMany(
    () => JobScreeningQuestionTemplateEntity,
    (template) => template.profile,
  )
  screeningQuestionTemplates: JobScreeningQuestionTemplateEntity[];
}
