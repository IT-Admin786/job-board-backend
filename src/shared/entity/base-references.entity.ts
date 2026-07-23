import { Column } from 'typeorm';

import { NameColumn, EmailColumn, MobileColumn } from '@/shared/decorators';
import { BaseAddressEntity } from './base-address.entity';

export class BaseReferencesEntity extends BaseAddressEntity {
  @NameColumn({ name: 'firstname' })
  firstName: string;

  @NameColumn({ name: 'lastname' })
  lastName: string;

  @NameColumn({ name: 'title' })
  title: string;

  @Column({ name: 'relationship', type: 'varchar', length: 255 })
  relationship: string;

  @EmailColumn({ name: 'email' })
  email: string;

  @MobileColumn({ name: 'mobile' })
  mobile: string;

  @Column({ name: 'from_date', type: 'date' })
  fromDate: Date;

  @Column({ name: 'to_date', type: 'date' })
  toDate: Date;

  @Column({ name: 'reference_letter', type: 'varchar', nullable: true })
  referenceLetter: string | null;
}
