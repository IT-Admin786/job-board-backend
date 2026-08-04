import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { CityEntity } from '@/common/cities/entity';
import { CountryEntity } from '@/common/countries/entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { DistrictAddressEntity } from '@/school/entity/district-addresses.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'states' })
@Index('IDX_COMMON_STATES_DELETED_AT', ['deletedAt'])
@Unique('UQ_COMMON_STATES_COUNTRY_ID_NAME', ['countryId', 'name'])
export class StateEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'state_id', type: 'integer' })
  stateId: number;

  @NameColumn({ name: 'name' })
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
