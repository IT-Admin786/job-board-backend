import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { DistrictEntity } from '@/school/entity/districts.entity';
import { BaseAddressEntity } from '@/shared/entity';
import { CountryEntity } from '@/common/entity/countries.entity';
import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';

@Entity({ schema: 'school', name: 'district_addresses' })
@Index('IDX_SCHOOL_DISTRICT_ADDRESSES_DELETED_AT', ['deletedAt'])
export class DistrictAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'district_address_id' })
  districtAddressId: string;

  @Column({ name: 'district_id', type: 'uuid' })
  districtId: string;

  // Relations

  @ManyToOne(() => DistrictEntity, (district) => district.addresses, {
    nullable: false,
  })
  @JoinColumn({ name: 'district_id' })
  district: DistrictEntity;

  @ManyToOne(() => CountryEntity, (country) => country.districtAddresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @ManyToOne(() => StateEntity, (state) => state.districtAddresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.districtAddresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;
}
