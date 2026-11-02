import {
  ExcelDateField,
  ExcelEmailField,
  ExcelMobileField,
  ExcelStringField,
} from '@/shared/decorators';
import { ImportAddressRowDto } from './import-address-row.dto';

// A reference and its address (the address columns of the Addresses sheet).
export class ImportReferenceRowDto extends ImportAddressRowDto {
  @ExcelStringField({ maxLength: 100 })
  firstName: string;

  @ExcelStringField({ maxLength: 100 })
  lastName: string;

  @ExcelStringField({ maxLength: 100 })
  title: string;

  @ExcelStringField({ maxLength: 255 })
  relationship: string;

  @ExcelEmailField()
  email: string;

  @ExcelMobileField()
  mobile: string;

  @ExcelDateField()
  fromDate: string;

  @ExcelDateField()
  toDate: string;

  @ExcelStringField({ maxLength: 500, optional: true })
  referenceLetter?: string;
}
