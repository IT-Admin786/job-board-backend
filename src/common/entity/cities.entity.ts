import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { StateEntity } from '@/common/entity/states.entity';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'cities' })
export class CityEntity extends BaseEntity {
  @PrimaryGeneratedColumn({ name: 'city_id', type: 'integer' })
  cityId: number;

  @Column({ name: 'name', type: 'varchar', length: 100 })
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
}
