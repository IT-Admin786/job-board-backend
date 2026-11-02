import {
  ExcelBooleanField,
  ExcelDateField,
  ExcelStringField,
} from '@/shared/decorators';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportCertificationRowDto extends ImportContactChildRowDto {
  @ExcelStringField({ maxLength: 255 })
  certificationArea: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  certificateId?: string;

  @ExcelDateField({ optional: true })
  issueDate?: string;

  @ExcelDateField({ optional: true })
  expirationDate?: string;

  @ExcelBooleanField({ optional: true })
  doesNotExpire: boolean = false;

  @ExcelStringField({ maxLength: 255, optional: true })
  address?: string;
}
