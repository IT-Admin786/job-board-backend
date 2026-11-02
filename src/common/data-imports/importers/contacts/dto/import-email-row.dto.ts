import { ExcelEmailField, ExcelEnumField } from '@/shared/decorators';
import { EmailTypeEnum } from '@/shared/types';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportEmailRowDto extends ImportContactChildRowDto {
  @ExcelEmailField()
  email: string;

  @ExcelEnumField(EmailTypeEnum, { optional: true })
  type: EmailTypeEnum = EmailTypeEnum.UNKNOWN;
}
