import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { StateEntity } from '@/common/states/entity';
import { JobAddressEntity } from '@/job/entity/job-addresses.entity';
import { JobApplicationAddressEntity } from '@/job/entity/job-application-addresses.entity';
import { DistrictAddressEntity } from '@/school/entity/district-addresses.entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'cities' })
@Index('IDX_COMMON_CITIES_DELETED_AT', ['deletedAt'])
@Unique('UQ_COMMON_CITIES_STATE_ID_NAME', ['stateId', 'name'])
export class CityEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'city_id', type: 'integer' })
  cityId: number;

  @NameColumn({ name: 'name' })
  name: string;

  @Column({ name: 'state_id', type: 'integer' })
  stateId: number;

  @Column({ name: 'code', type: 'varchar', length: 10, nullable: true })
  code: string | null;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => StateEntity, (state) => state.cities, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @OneToMany(() => DistrictAddressEntity, (address) => address.city, {
    nullable: true,
  })
  districtAddresses: DistrictAddressEntity[] | null;

  @OneToMany(() => JobAddressEntity, (address) => address.city, {
    nullable: true,
  })
  jobAddresses: JobAddressEntity[] | null;

  @OneToMany(() => JobApplicationAddressEntity, (address) => address.city, {
    nullable: true,
  })
  jobApplicationAddresses: JobApplicationAddressEntity[] | null;

  @OneToMany(() => ContactReferenceEntity, (reference) => reference.city, {
    nullable: true,
  })
  contactReferences: ContactReferenceEntity[] | null;

  @OneToMany(() => ContactAddressEntity, (address) => address.city, {
    nullable: true,
  })
  contactAddresses: ContactAddressEntity[] | null;
}
