import { IsEnum } from 'class-validator';

import { NameField, StringField, UuidField } from '@/shared/decorators';
import { LanguageAbilityEnum } from '@/shared/types';

export class CreateContactLanguageDto {
  @UuidField({
    description: 'Language id',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
  })
  languageId: string;

  @NameField({
    description: 'Language name',
    example: 'English',
    maxLength: 255,
  })
  languageName: string;

  @StringField({
    description: 'Speaking ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  speakingAbility?: LanguageAbilityEnum;

  @StringField({
    description: 'Reading ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  readingAbility?: LanguageAbilityEnum;

  @StringField({
    description: 'Writing ability',
    example: LanguageAbilityEnum.FLUENT,
    enum: LanguageAbilityEnum,
    optional: true,
  })
  @IsEnum(LanguageAbilityEnum)
  writingAbility?: LanguageAbilityEnum;
}
