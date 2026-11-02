import { ExcelEnumField, ExcelStringField } from '@/shared/decorators';
import { LanguageAbilityEnum } from '@/shared/types';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportLanguageRowDto extends ImportContactChildRowDto {
  @ExcelStringField({ maxLength: 255 })
  languageName: string;

  @ExcelEnumField(LanguageAbilityEnum, { optional: true })
  speakingAbility: LanguageAbilityEnum = LanguageAbilityEnum.NONE;

  @ExcelEnumField(LanguageAbilityEnum, { optional: true })
  readingAbility: LanguageAbilityEnum = LanguageAbilityEnum.NONE;

  @ExcelEnumField(LanguageAbilityEnum, { optional: true })
  writingAbility: LanguageAbilityEnum = LanguageAbilityEnum.NONE;
}
