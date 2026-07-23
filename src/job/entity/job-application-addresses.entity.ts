import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseAddressEntity } from '@/shared/entity';
import { JobApplicationEntity } from './job-applications.entity';
import { CountryEntity } from '@/common/entity/countries.entity';
import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';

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

  @ManyToOne(
    () => CountryEntity,
    (country) => country.jobApplicationAddresses,
    {
      nullable: false,
      onDelete: 'RESTRICT',
    },
  )
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @ManyToOne(() => StateEntity, (state) => state.jobApplicationAddresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.jobApplicationAddresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;
}
