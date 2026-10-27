import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { LanguageAbilityEnum } from '@/shared/types';

export class ContactLanguageResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  contactLanguageId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  languageId: string;

  @StringField({ example: 'English' })
  languageName: string;

  @StringField({
    enum: LanguageAbilityEnum,
    example: LanguageAbilityEnum.FLUENT,
  })
  speakingAbility: LanguageAbilityEnum;

  @StringField({
    enum: LanguageAbilityEnum,
    example: LanguageAbilityEnum.FLUENT,
  })
  readingAbility: LanguageAbilityEnum;

  @StringField({
    enum: LanguageAbilityEnum,
    example: LanguageAbilityEnum.FLUENT,
  })
  writingAbility: LanguageAbilityEnum;
}
