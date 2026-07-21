import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from 'typeorm';

import { StateEntity } from '@/common/entity/states.entity';

@Entity({ schema: 'common', name: 'cities' })
export class CityEntity {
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

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp', nullable: true })
  updatedAt: Date | null;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  // Relations

  @ManyToOne(() => StateEntity, (state) => state.cities, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;
}
