import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseAddressWithoutLabelEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_application_addresses' })
export class JobApplicationAddressEntity extends BaseAddressWithoutLabelEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_address_id' })
  jobApplicationAddressId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  // Relations

  @OneToOne(() => JobApplicationEntity, (application) => application.address, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
