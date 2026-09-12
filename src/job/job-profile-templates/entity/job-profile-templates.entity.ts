import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfileTemplateTypeEnum } from '@/job/types';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_profile_templates' })
@Index('IDX_JOB_PROFILE_TEMPLATES_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_JOB_PROFILE_TEMPLATES_DELETED_AT', ['deletedAt'])
export class JobProfileTemplateEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_profile_template_id' })
  jobProfileTemplateId: string;

  @Column({ name: 'job_profile_id', type: 'uuid' })
  jobProfileId: string;

  @Column({
    name: 'type',
    type: 'enum',
    enum: JobProfileTemplateTypeEnum,
  })
  type: JobProfileTemplateTypeEnum;

  @Column({ name: 'content', type: 'text' })
  content: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => JobProfileEntity, (profile) => profile.templates, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_profile_id' })
  profile: JobProfileEntity;
}
