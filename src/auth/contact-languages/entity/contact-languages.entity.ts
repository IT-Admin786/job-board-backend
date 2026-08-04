import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity/contacts.entity';
import { LanguageEntity } from '@/common/languages/entity';
import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { LanguageAbilityEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'contact_languages' })
@Index('IDX_CONTACT_LANGUAGES_DELETED_AT', ['deletedAt'])
@Index(['contactId', 'languageName'], {
  unique: true,
})
export class ContactLanguageEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'contact_language_id' })
  contactLanguageId: string;

  @NameColumn({ name: 'language_name', length: 255 })
  languageName: string;

  @Column('uuid', { name: 'language_id' })
  languageId: string;

  @Column({ name: 'contact_id', type: 'uuid' })
  contactId: string;

  @Column({
    name: 'speaking_ability',
    type: 'enum',
    enum: LanguageAbilityEnum,
    default: LanguageAbilityEnum.NONE,
  })
  speakingAbility: LanguageAbilityEnum;

  @Column({
    name: 'reading_ability',
    type: 'enum',
    enum: LanguageAbilityEnum,
    default: LanguageAbilityEnum.NONE,
  })
  readingAbility: LanguageAbilityEnum;

  @Column({
    name: 'writing_ability',
    type: 'enum',
    enum: LanguageAbilityEnum,
    default: LanguageAbilityEnum.NONE,
  })
  writingAbility: LanguageAbilityEnum;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.languages, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;

  @ManyToOne(() => LanguageEntity, (language) => language.contactLanguages, {
    nullable: false,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'language_id' })
  language: LanguageEntity;
}
