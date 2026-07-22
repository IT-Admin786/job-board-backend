import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { DistrictEntity } from '@/school/entity/districts.entity';
import { PointType } from '@/shared/types';
import { BaseEntity } from '@/shared/entity';
import { GeoSpatialColumn } from '@/shared/decorators';

@Entity({ schema: 'school', name: 'district_addresses' })
@Index('IDX_SCHOOL_DISTRICT_ADDRESSES_DELETED_AT', ['deletedAt'])
export class DistrictAddressEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'district_address_id' })
  districtAddressId: string;

  @Column({ name: 'district_id', type: 'uuid' })
  districtId: string;

  @Column({ name: 'label', type: 'varchar', length: 255 })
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

  @ManyToOne(() => DistrictEntity, (district) => district.addresses, {
    nullable: false,
  })
  @JoinColumn({ name: 'district_id' })
  district: DistrictEntity;
}
