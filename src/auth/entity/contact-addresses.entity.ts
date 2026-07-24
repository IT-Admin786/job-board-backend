import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseAddressEntity } from '@/shared/entity';
import { ContactEntity } from './contacts.entity';
import { CountryEntity } from '@/common/entity/countries.entity';
import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';
import { MobileColumn, NameColumn } from '@/shared/decorators';

@Entity({ schema: 'auth', name: 'contact_addresses' })
@Index(['contactId', 'label'], { unique: true })
@Index('IDX_CONTACT_ADDRESSES_DELETED_AT', ['deletedAt'])
export class ContactAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_address_id' })
  contactAddressId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  @NameColumn({ name: 'contact_person', nullable: true })
  contactPerson: string | null;

  @MobileColumn({ name: 'contact_phone', nullable: true })
  contactPhone: string | null;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.addresses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => CountryEntity, (country) => country.contactAddresses, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @ManyToOne(() => StateEntity, (state) => state.contactAddresses, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.contactAddresses, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;
}
