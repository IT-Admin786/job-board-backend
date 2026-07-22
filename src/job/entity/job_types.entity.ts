import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_types' })
@Index('IDX_JOB_JOB_TYPES_DELETED_AT', ['deletedAt'])
export class JobTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_type_id' })
  jobTypeId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
  name: string;
}
