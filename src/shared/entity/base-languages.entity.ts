import { Column } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { LanguageAbilityEnum } from '@/shared/types';

export class BaseLanguageEntity {
  @NameColumn({ name: 'language_name', length: 255 })
  languageName: string;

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
}
