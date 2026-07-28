import {
  Column,
  Entity,
  Index,
  Unique,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CountryEntity } from '@/common/countries/entities';
import { CityEntity } from '@/common/cities/entities';
import { BaseEntity } from '@/shared/entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { DistrictAddressEntity } from '@/school/entity/district-addresses.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { ContactReferenceEntity } from '@/auth/entity/contact-references.entity';
import { ContactAddressEntity } from '@/auth/entity/contact-addresses.entity';

@Entity({ schema: 'common', name: 'states' })
@Index('IDX_COMMON_STATES_DELETED_AT', ['deletedAt'])
@Unique('UQ_COMMON_STATES_COUNTRY_ID_NAME', ['countryId', 'name'])
export class StateEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'state_id', type: 'integer' })
  stateId: number;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name: string;

  @Column({
    name: 'code',
    type: 'varchar',
    length: 10,
    unique: true,
    nullable: true,
  })
  code: string | null;

  @Column({ name: 'country_id', type: 'integer' })
  countryId: number;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => CountryEntity, (country) => country.states, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @OneToMany(() => CityEntity, (city) => city.state, {
    nullable: true,
  })
  cities: CityEntity[] | null;

  @OneToMany(() => DistrictAddressEntity, (address) => address.state, {
    nullable: true,
  })
  districtAddresses: DistrictAddressEntity[] | null;

  @OneToMany(() => JobAddressEntity, (address) => address.state, {
    nullable: true,
  })
  jobAddresses: JobAddressEntity[] | null;

  @OneToMany(() => JobApplicationAddressEntity, (address) => address.state, {
    nullable: true,
  })
  jobApplicationAddresses: JobApplicationAddressEntity[] | null;

  @OneToMany(() => ContactReferenceEntity, (reference) => reference.state, {
    nullable: true,
  })
  contactReferences: ContactReferenceEntity[] | null;

  @OneToMany(() => ContactAddressEntity, (address) => address.state, {
    nullable: true,
  })
  contactAddresses: ContactAddressEntity[] | null;
}
