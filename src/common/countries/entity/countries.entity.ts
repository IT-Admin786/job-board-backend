import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { StateEntity } from '@/common/states/entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { DistrictAddressEntity } from '@/school/entity/district-addresses.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'countries' })
@Index('IDX_COMMON_COUNTRIES_DELETED_AT', ['deletedAt'])
export class CountryEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'country_id', type: 'integer' })
  countryId: number;

  @NameColumn({ name: 'name', unique: true })
  name: string;

  @Column({
    name: 'iso2_code',
    type: 'varchar',
    length: 2,
    unique: true,
    nullable: true,
  })
  iso2Code: string | null;

  @Column({
    name: 'iso3_code',
    type: 'varchar',
    length: 3,
    unique: true,
    nullable: true,
  })
  iso3Code: string | null;

  @Column({ name: 'phone_code', type: 'varchar', length: 20, unique: true })
  phoneCode: string;

  @Column({ name: 'currency_code', type: 'varchar', length: 3, unique: true })
  currencyCode: string;

  @Column({ name: 'timezone', type: 'varchar', length: 100, nullable: true })
  timezone: string | null;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
    select: false,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(() => StateEntity, (state) => state.country, {
    nullable: true,
  })
  states: StateEntity[] | null;

  @OneToMany(() => DistrictAddressEntity, (address) => address.country, {
    nullable: true,
  })
  districtAddresses: DistrictAddressEntity[] | null;

  @OneToMany(() => JobAddressEntity, (address) => address.country, {
    nullable: true,
  })
  jobAddresses: JobAddressEntity[] | null;

  @OneToMany(() => JobApplicationAddressEntity, (address) => address.country, {
    nullable: true,
  })
  jobApplicationAddresses: JobApplicationAddressEntity[] | null;

  @OneToMany(() => ContactReferenceEntity, (reference) => reference.country, {
    nullable: true,
  })
  contactReferences: ContactReferenceEntity[] | null;

  @OneToMany(() => ContactAddressEntity, (address) => address.country, {
    nullable: true,
  })
  contactAddresses: ContactAddressEntity[] | null;
}
