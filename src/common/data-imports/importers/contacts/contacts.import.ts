import { UnprocessableEntityException } from '@nestjs/common';

import type { SkipsUnknownSheets, WithMultipleSheets } from '@/shared/types';
import { CONTACT_IMPORT_LIMITS, CONTACT_IMPORT_SHEETS } from './constants';
import { ContactSheetImport } from './contact-sheet.import';
import {
  ImportAddressRowDto,
  ImportCertificationRowDto,
  ImportContactRowDto,
  ImportEducationRowDto,
  ImportEmailRowDto,
  ImportEmploymentRowDto,
  ImportLanguageRowDto,
  ImportPhoneRowDto,
  ImportReferenceRowDto,
} from './dto';

// The contacts workbook, one sheet per table:
//
//   const contactsImport = new ContactsImport();
//   await excelService.import(contactsImport, file);
//   contactsImport.emails.rows; // the valid rows of the Emails sheet
export class ContactsImport implements WithMultipleSheets, SkipsUnknownSheets {
  readonly contacts = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.contacts,
    ImportContactRowDto,
    CONTACT_IMPORT_LIMITS.maxContacts,
  );
  readonly emails = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.emails,
    ImportEmailRowDto,
  );
  readonly phones = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.phones,
    ImportPhoneRowDto,
  );
  readonly employment = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.employment,
    ImportEmploymentRowDto,
  );
  readonly educations = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.educations,
    ImportEducationRowDto,
  );
  readonly certifications = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.certifications,
    ImportCertificationRowDto,
  );
  readonly languages = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.languages,
    ImportLanguageRowDto,
  );
  readonly addresses = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.addresses,
    ImportAddressRowDto,
  );
  readonly references = new ContactSheetImport(
    CONTACT_IMPORT_SHEETS.references,
    ImportReferenceRowDto,
  );

  sheets() {
    return Object.fromEntries(
      this.allSheets().map((sheet) => [sheet.name, sheet]),
    );
  }

  // Only the Contacts sheet is required.
  onUnknownSheet(sheetName: string) {
    if (sheetName === CONTACT_IMPORT_SHEETS.contacts) {
      throw new UnprocessableEntityException('The file has no Contacts sheet.');
    }
  }

  allSheets() {
    return [
      this.contacts,
      this.emails,
      this.phones,
      this.employment,
      this.educations,
      this.certifications,
      this.languages,
      this.addresses,
      this.references,
    ];
  }
}
