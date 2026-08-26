import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { AddressEntity } from '@/school/addresses/entity';
import { SchoolEntity } from '@/school/entity/schools.entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'school', name: 'districts' })
@Index('IDX_SCHOOL_DISTRICTS_DELETED_AT', ['deletedAt'])
export class DistrictEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'district_id',
  })
  districtId: string;

  @Column({ name: 'name', type: 'varchar', length: 255, unique: true })
  name: string;

  @Column('uuid', { name: 'address_id', nullable: true })
  addressId: string;

  // Relations

  @OneToMany(() => SchoolEntity, (school) => school.district, {
    nullable: true,
  })
  schools: SchoolEntity[];

  @ManyToOne(() => AddressEntity, (address) => address.district, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'address_id' })
  addresses: AddressEntity[];
}
