import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { DistrictAddressEntity } from '@/school/district-addresses/entity';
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

  // Relations

  @OneToMany(() => SchoolEntity, (school) => school.district, {
    nullable: true,
  })
  schools: SchoolEntity[];

  @OneToMany(
    () => DistrictAddressEntity,
    (districtAddress) => districtAddress.district,
    {
      nullable: false,
      onDelete: 'RESTRICT',
    },
  )
  addresses: DistrictAddressEntity[];
}
