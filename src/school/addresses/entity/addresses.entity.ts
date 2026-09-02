import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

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
}
