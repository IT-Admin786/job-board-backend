import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CityEntity } from '@/common/cities/entity';
import { CountryEntity } from '@/common/countries/entity';
import { StateEntity } from '@/common/states/entity';
import { JobEntity } from '@/job/jobs/entity';
import { DistrictEntity } from '@/school/districts/entity';
import { SchoolEntity } from '@/school/schools/entity';
import { BaseAddressWithoutLabelEntity } from '@/shared/entity';

@Entity({ schema: 'school', name: 'addresses' })
@Index('IDX_ADDRESSES_DELETED_AT', ['deletedAt'])
export class AddressEntity extends BaseAddressWithoutLabelEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'address_id' })
  addressId: string;

  // Relations
  @OneToMany(() => DistrictEntity, (district) => district.addresses)
  districts: DistrictEntity[];

  @OneToMany(() => SchoolEntity, (school) => school.addresses)
  schools: SchoolEntity[];

  @OneToMany(() => JobEntity, (job) => job.address)
  jobs: JobEntity[];

  @ManyToOne(() => CountryEntity, (country) => country.addresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @ManyToOne(() => StateEntity, (state) => state.addresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.addresses, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;
}
