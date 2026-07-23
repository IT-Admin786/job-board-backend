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
}
