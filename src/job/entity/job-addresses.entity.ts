import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseAddressEntity } from '@/shared/entity';
import { JobEntity } from '@/job/entity/jobs.entity';

@Entity({ schema: 'job', name: 'job_addresses' })
@Index('IDX_JOB_ADDRESSES_DELETED_AT', ['deletedAt'])
export class JobAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_address_id' })
  jobAddressId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  // Relations

  @ManyToOne(() => JobEntity, (job) => job.addresses, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: JobEntity;
}
