import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { StateEntity } from '@/common/entity/states.entity';

@Entity({ schema: 'common', name: 'countries' })
export class CountryEntity {
  @PrimaryGeneratedColumn({ name: 'country_id', type: 'integer' })
  countryId: number;

  @Column({ name: 'name', type: 'varchar', length: 100 })
  name: string;

  @Column({
    name: 'iso2_code',
    type: 'varchar',
    length: 2,
    unique: true,
    nullable: true,
  })
  iso2Code: string;

  @Column({
    name: 'iso3_code',
    type: 'varchar',
    length: 3,
    unique: true,
    nullable: true,
  })
  iso3Code: string;

  @Column({ name: 'phone_code', type: 'varchar', length: 20, unique: true })
  phoneCode: string;

  @Column({ name: 'currency_code', type: 'varchar', length: 3, unique: true })
  currencyCode: string;

  @Column({ name: 'timezone', type: 'varchar', length: 100, nullable: true })
  timezone: string | null;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp', nullable: true })
  updatedAt: Date | null;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;

  // Relations

  @OneToMany(() => StateEntity, (state) => state.country, {
    nullable: true,
  })
  states: StateEntity[] | null;
}
