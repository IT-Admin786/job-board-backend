import { ValidateIf } from 'class-validator';

import {
  ExcelBooleanField,
  ExcelDateField,
  ExcelEnumField,
  ExcelStringField,
} from '@/shared/decorators';
import { ExcelRowDto } from '@/shared/dto';
import { ContactImportRoleEnum, GenderEnum } from '@/shared/types';

// A row of the Contacts sheet. contact_key links it to its rows in the
// other sheets.
export class ImportContactRowDto extends ExcelRowDto {
  @ExcelStringField({ maxLength: 50 })
  contactKey: string;

  @ExcelEnumField(ContactImportRoleEnum)
  role: ContactImportRoleEnum;

  @ExcelStringField({ maxLength: 100 })
  firstName: string;

  @ExcelStringField({ maxLength: 100, optional: true })
  lastName?: string;

  @ExcelDateField({ optional: true })
  dob?: string;

  @ExcelEnumField(GenderEnum, { optional: true })
  gender?: GenderEnum;

  @ExcelStringField({ maxLength: 500, optional: true })
  linkedinUrl?: string;

  @ExcelStringField({ maxLength: 500, optional: true })
  websiteUrl?: string;

  @ExcelStringField({ maxLength: 5000, optional: true })
  bio?: string;

  // Saved as the unverified school name. Employers must have one (see
  // SaveEmployerAccountDto).
  @ValidateIf(
    (row: ImportContactRowDto) =>
      row.role === ContactImportRoleEnum.EMPLOYER ||
      row.schoolName !== undefined,
  )
  @ExcelStringField({ maxLength: 255 })
  schoolName?: string;

  // Do Not Disturb. "no" leaves an existing contact's setting as it is.
  @ExcelBooleanField({ optional: true })
  dnd: boolean = false;
}
