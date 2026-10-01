import { Column } from 'typeorm';

import { GeoSpatialColumn, NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import type { PointType } from '@/shared/types';

export class BaseAddressWithoutLabelEntity extends BaseEntity {
  @Column({ name: 'address_line_1', type: 'text', nullable: true })
  addressLine1: string | null;

  @Column({ name: 'address_line_2', type: 'text', nullable: true })
  addressLine2: string | null;

  @Column({ name: 'country', type: 'varchar', length: 100 })
  country: string;

  @Column({ name: 'country_code', type: 'varchar', length: 3, default: 'US' })
  countryCode: string;

  @Column({ name: 'state', type: 'varchar', length: 100 })
  state: string;

  @Column({ name: 'state_code', type: 'varchar', length: 10, nullable: true })
  stateCode: string | null;

  @Column({ name: 'city', type: 'varchar', length: 100 })
  city: string;

  @Column({ name: 'zip_code', type: 'varchar', length: 10 })
  zipCode: string;

  @GeoSpatialColumn({ nullable: true })
  location: PointType | null;
}

export class BaseAddressEntity extends BaseAddressWithoutLabelEntity {
  @NameColumn({ name: 'label', length: 255 })
  label: string;
}
