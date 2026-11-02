import {
  ExcelBooleanField,
  ExcelDateField,
  ExcelEnumField,
  ExcelNumberField,
  ExcelStringField,
} from '@/shared/decorators';
import { EducationLevel } from '@/shared/types';
import { ImportContactChildRowDto } from './import-contact-child-row.dto';

export class ImportEducationRowDto extends ImportContactChildRowDto {
  @ExcelEnumField(EducationLevel)
  educationLevel: EducationLevel;

  @ExcelStringField({ maxLength: 100, optional: true })
  schoolType?: string;

  @ExcelStringField({ maxLength: 255 })
  nameOfSchool: string;

  @ExcelStringField({ maxLength: 255, optional: true })
  address?: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  state?: string;

  @ExcelDateField({ optional: true })
  graduationDate?: string;

  @ExcelBooleanField({ optional: true })
  isCurrentlyPursuing: boolean = false;

  @ExcelStringField({ maxLength: 100, optional: true })
  degree?: string;

  @ExcelNumberField({ min: 0, max: 10, optional: true })
  gpa?: number;
}
