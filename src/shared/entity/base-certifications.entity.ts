import { Column } from 'typeorm';

import {
  BooleanColumn,
  NameColumn,
  StringColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity/base.entity';

export class BaseCertificationEntity extends BaseEntity {
  @NameColumn({ name: 'certification_area', length: 255 })
  certificationArea: string;

  @UuidColumn({ name: 'certification_area_id', nullable: true })
  certificationAreaId?: string | null;

  @StringColumn({ name: 'certificate_id', length: 255, nullable: true })
  certificateId?: string | null;

  @Column({ name: 'issue_date', type: 'date', nullable: true })
  issueDate: Date | null;

  @Column({ name: 'expiration_date', type: 'date', nullable: true })
  expirationDate: Date | null;

  @BooleanColumn({ name: 'does_not_expire', nullable: true })
  doesNotExpire: boolean | null;

  @StringColumn({
    name: 'address',
    nullable: true,
  })
  address: string | null;
}
