import { Column } from 'typeorm';

import { GeoSpatialColumn, NameColumn } from '@/shared/decorators';
import { PointType } from '@/shared/types';
import { BaseEntity } from '@/shared/entity';

export class BaseAddressEntity extends BaseEntity {
  @NameColumn({ name: 'label', length: 255 })
  label: string;

  @Column({ name: 'address_line_1', type: 'text' })
  addressLine1: string;

  @Column({ name: 'address_line_2', type: 'text', nullable: true })
  addressLine2: string | null;

  @Column({ name: 'country_id', type: 'integer' })
  countryId: number;

  @Column({ name: 'state_id', type: 'integer' })
  stateId: number;

  @Column({ name: 'city_id', type: 'integer' })
  cityId: number;

  @Column({ name: 'zip_code', type: 'varchar', length: 10 })
  zipCode: string;

  @GeoSpatialColumn()
  location: PointType | null;
}
