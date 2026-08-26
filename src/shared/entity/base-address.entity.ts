import { Column } from 'typeorm';

import { GeoSpatialColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { PointType } from '@/shared/types';

export class BaseAddressWithoutLabelEntity extends BaseEntity {
  @Column({ name: 'address_line_1', type: 'text', nullable: true })
  addressLine1: string | null;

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

export class BaseAddressEntity extends BaseAddressWithoutLabelEntity {
  @NameColumn({ name: 'label', length: 255 })
  label: string;
}
