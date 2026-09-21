import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { BaseAddressEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_application_addresses' })
export class JobApplicationAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_application_address_id' })
  jobApplicationAddressId: string;

  @Column({ name: 'job_application_id', type: 'uuid' })
  jobApplicationId: string;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (application) => application.addresses,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;
}
