import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobEntity } from '@/job/jobs/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job-categories' })
@Index('IDX_JOB_CATEGORIES_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_JOB_CATEGORIES_DELETED_AT', ['deletedAt'])
export class JobCategoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_category_id' })
  jobCategoryId: string;

  @NameColumn({ name: 'name', unique: true })
  name: string;

  @Column({
    name: 'image_url',
    type: 'varchar',
    nullable: true,
  })
  imageUrl: string | null;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(() => JobEntity, (job) => job.category)
  jobs: JobEntity[];

  @OneToMany(() => JobProfileEntity, (profile) => profile.category)
  profiles: JobProfileEntity[];
}
