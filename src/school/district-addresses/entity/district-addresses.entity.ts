import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CityEntity } from '@/common/cities/entity';
import { CountryEntity } from '@/common/countries/entity';
import { StateEntity } from '@/common/states/entity';
import { DistrictEntity } from '@/school/entity/districts.entity';
import { BaseAddressEntity } from '@/shared/entity';

@Entity({ schema: 'school', name: 'district_addresses' })
@Index('IDX_SCHOOL_DISTRICT_ADDRESSES_DELETED_AT', ['deletedAt'])
@Index('UQ_DISTRICT_ADDRESS_DISTRICT_ID_LABEL', ['districtId', 'label'], {
  unique: true,
  where: '"label" IS NOT NULL',
})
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
