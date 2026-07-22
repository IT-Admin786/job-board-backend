import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_benefits' })
@Index('IDX_JOB_JOB_BENEFITS_DELETED_AT', ['deletedAt'])
export class JobBenefitEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_benefit_id' })
  jobBenefitId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @Column({ name: 'name', type: 'varchar', length: 255, unique: true })
  name: string;
}
