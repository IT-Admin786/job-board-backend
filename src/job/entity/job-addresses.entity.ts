import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { GeoSpatialColumn, NameColumn } from '@/shared/decorators';
import { PointType } from '@/shared/types';
import { JobEntity } from '@/job/entity/jobs.entity';

@Entity({ schema: 'job', name: 'job_addresses' })
@Index('IDX_JOB_ADDRESSES_DELETED_AT', ['deletedAt'])
export class JobAddressEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_address_id' })
  jobAddressId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @NameColumn({ name: 'label', length: 255 })
  label: string;

  @Column({ name: 'address_line_1', type: 'text' })
  addressLine1: string;

  @Column({ name: 'address_line_2', type: 'text', nullable: true })
  addressLine2: string | null;

  @Column({ name: 'country_id', type: 'integer' })
  countryId: number;

  @Column({ name: 'state_id', type: 'integer' })
  stateId: number;

  @Column({ name: 'city_id', type: 'integer' })
  cityId: number;

  @Column({ name: 'zip_code', type: 'varchar', length: 10 })
  zipCode: string;

  @GeoSpatialColumn()
  location: PointType | null;

  // Relations

  @ManyToOne(() => JobEntity, (job) => job.addresses, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: JobEntity;
}
