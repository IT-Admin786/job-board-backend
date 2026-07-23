import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CountryEntity } from '@/common/entity/countries.entity';
import { CityEntity } from '@/common/entity/cities.entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'states' })
@Index('IDX_COMMON_STATES_DELETED_AT', ['deletedAt'])
export class StateEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'state_id', type: 'integer' })
  stateId: number;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'code', type: 'varchar', length: 10, nullable: true })
  code: string | null;

  @Column({ name: 'country_id', type: 'integer' })
  countryId: number;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => CountryEntity, (country) => country.states, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @OneToMany(() => CityEntity, (city) => city.state, {
    nullable: true,
  })
  cities: CityEntity[] | null;
}
