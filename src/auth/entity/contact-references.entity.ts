import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { BaseReferencesEntity } from '@/shared/entity';
import { ContactEntity } from './contacts.entity';
import { CountryEntity } from '@/common/entity/countries.entity';
import { StateEntity } from '@/common/entity/states.entity';
import { CityEntity } from '@/common/entity/cities.entity';

@Entity({ schema: 'auth', name: 'contact_references' })
@Index('IDX_CONTACT_REFERENCE_DELETED_AT', ['deletedAt'])
@Index(['contactId', 'email'], { unique: true })
@Index(['contactId', 'mobile'], { unique: true })
export class ContactReferenceEntity extends BaseReferencesEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_reference_id' })
  contactReferenceId: string;

  @Column('uuid', { name: 'contact_id' })
  contactId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.references, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => CountryEntity, (country) => country.contactReferences, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @ManyToOne(() => StateEntity, (state) => state.contactReferences, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.contactReferences, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;
}
