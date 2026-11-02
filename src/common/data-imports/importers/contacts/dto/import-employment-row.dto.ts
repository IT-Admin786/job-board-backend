import {
  ExcelBooleanField,
  ExcelDateField,
  ExcelEmailField,
  ExcelMobileField,
  ExcelStringField,
} from '@/shared/decorators';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportEmploymentRowDto extends ImportContactChildRowDto {
  @ExcelStringField({ maxLength: 100 })
  schoolName: string;

  @ExcelStringField({ maxLength: 100 })
  title: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  employerName?: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  employerAddressLine1?: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  employerAddressLine2?: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  employerCity?: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  employerState?: string;

  @ExcelStringField({ maxLength: 10, optional: true })
  employerZipcode?: string;

  @ExcelMobileField({ optional: true })
  employerMobile?: string;

  @ExcelEmailField({ optional: true })
  employerEmail?: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  supervisorName?: string;

  @ExcelMobileField({ optional: true })
  supervisorMobile?: string;

  @ExcelEmailField({ optional: true })
  supervisorEmail?: string;

  @ExcelDateField()
  fromDate: string;

  @ExcelDateField({ optional: true })
  toDate?: string;

  @ExcelBooleanField({ optional: true })
  currentlyWorking: boolean = false;

  @ExcelBooleanField({ optional: true })
  canContactEmployer: boolean = true;

  @ExcelStringField({ maxLength: 5000, optional: true })
  reasonForLeaving?: string;

  @ExcelStringField({ maxLength: 5000, optional: true })
  description?: string;
}
