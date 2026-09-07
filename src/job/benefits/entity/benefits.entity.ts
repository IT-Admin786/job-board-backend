import { Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'benefits' })
@Index('IDX_JOB_BENEFITS_DELETED_AT', ['deletedAt'])
export class BenefitEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'benefit_id' })
  benefitId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
  name: string;
}
