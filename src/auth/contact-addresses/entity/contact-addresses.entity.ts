import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseAddressEntity } from '@/shared/entity';
import { CountryEntity } from '@/common/countries/entity';
import { StateEntity } from '@/common/states/entity';
import { CityEntity } from '@/common/cities/entity';
import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';

@Entity({ schema: 'auth', name: 'contact_addresses' })
@Index(['contactId', 'label'], { unique: true })
@Index('IDX_CONTACT_ADDRESSES_DELETED_AT', ['deletedAt'])
export class ContactAddressEntity extends BaseAddressEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_address_id' })
  contactAddressId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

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
