import { IsEnum } from 'class-validator';

import { StringField, UuidField } from '@/shared/decorators';
import { LanguageAbilityEnum } from '@/shared/types';

export class CreateContactLanguageDto {
  @UuidField({ description: 'contact the language belongs to' })
  contactId: string;

  @UuidField({
    description: 'language, its name is stored as the language name',
  })
  languageId: string;

  @StringField({
    description: 'speaking ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  speakingAbility?: LanguageAbilityEnum;

  @StringField({
    description: 'reading ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  readingAbility?: LanguageAbilityEnum;

  @StringField({
    description: 'writing ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  writingAbility?: LanguageAbilityEnum;
}
