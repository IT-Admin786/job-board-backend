import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { JobBenefitEntity } from '@/job/entity/job-benefits.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'benefits' })
@Index('IDX_JOB_BENEFITS_DELETED_AT', ['deletedAt'])
export class BenefitEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'benefit_id' })
  benefitId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
  name: string;

  // Relations

  @OneToMany(() => JobBenefitEntity, (jobBenefit) => jobBenefit.benefit, {
    nullable: true,
  })
  jobBenefits: JobBenefitEntity[] | null;
}
