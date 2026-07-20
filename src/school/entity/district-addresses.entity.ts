import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { DistrictEntity } from '@/school/entity/districts.entity';
import { PointType } from '@/shared/types';

@Entity({ schema: 'school', name: 'district_addresses' })
export class DistrictAddressEntity {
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

  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  location: PointType | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @UpdateDateColumn({ name: 'updated_at', nullable: true })
  updatedAt: Date | null;

  // Relations

  @ManyToOne(() => DistrictEntity, (district) => district.addresses, {
    nullable: false,
  })
  @JoinColumn({ name: 'district_id' })
  district: DistrictEntity;
}
