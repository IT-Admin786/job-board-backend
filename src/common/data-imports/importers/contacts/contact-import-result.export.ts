import type {
  ContactImportColumn,
  ContactImportSheetKey,
} from '@/common/data-imports/types';
import type {
  ExcelExportCell,
  ExcelHeadedRow,
  FromArray,
  WithMultipleSheets,
} from '@/shared/types';
import { toCamelCase } from '@/shared/utils';
import { CONTACT_IMPORT_COLUMNS, CONTACT_IMPORT_SHEETS } from './constants';
import { ContactImportOutcome } from './contact-import-outcome';
import { ContactTemplateSheet } from './contact-template-sheet.export';
import { ContactsImport } from './contacts.import';

const ERROR_MESSAGE_COLUMN: ContactImportColumn = {
  heading: 'error_message',
  format: 'Why the row was not imported; ignored on upload',
};

// A sheet of a result file: the template's columns with the given rows.
export class ContactImportResultSheet
  extends ContactTemplateSheet
  implements FromArray<ExcelExportCell[]>
{
  constructor(
    columns: ContactImportColumn[],
    private readonly rows: ExcelExportCell[][],
  ) {
    super(columns);
  }

  array() {
    return this.rows;
  }
}

// The two result files of a contacts import, with the template's sheets
// and columns and the values as they were uploaded:
//
// - imported: the rows that were imported. contact_key is the contact's
//   id, linked to its page in the admin app.
// - errors: the rows that were not imported, with an error_message column.
//   Rows of a contact that exists carry its id as contact_key, linked to its
//   page, so the fixed file can be uploaded again without its Contacts row
//   (the import reads a link's text).
//
//   const result = new ContactImportResultExport(workbook, outcome, contactIdOf, appUrl);
//   result.importedRows; // 0 when nothing was imported
//   await excelService.raw(result.imported());
export class ContactImportResultExport {
  importedRows = 0;
  errorRows = 0;
  private readonly importedSheets: Record<string, ContactImportResultSheet> =
    {};
  private readonly errorSheets: Record<string, ContactImportResultSheet> = {};

  constructor(
    workbook: ContactsImport,
    outcome: ContactImportOutcome,
    // The id of the existing contact a row of another sheet belongs to.
    private readonly contactIdOf: (contactKey: string) => string | undefined,
    private readonly appUrl: string | null,
  ) {
    for (const key of Object.keys(
      CONTACT_IMPORT_SHEETS,
    ) as ContactImportSheetKey[]) {
      const sheet = workbook[key];
      const columns = CONTACT_IMPORT_COLUMNS[key];
      const imported: ExcelExportCell[][] = [];
      const errors: ExcelExportCell[][] = [];

      for (const row of sheet.headed) {
        const contactId = outcome.contactIdOf(sheet.name, row.rowNumber);
        const messages = outcome.errorsOf(sheet.name, row.rowNumber);

        if (contactId) {
          imported.push(this.importedCells(columns, row, contactId));
        } else if (messages) {
          errors.push([
            ...this.errorCells(columns, row, key),
            messages.join(' '),
          ]);
        }
      }

      this.importedRows += imported.length;
      this.errorRows += errors.length;
      this.importedSheets[sheet.name] = new ContactImportResultSheet(
        columns,
        imported,
      );
      this.errorSheets[sheet.name] = new ContactImportResultSheet(
        [...columns, ERROR_MESSAGE_COLUMN],
        errors,
      );
    }
  }

  imported(): WithMultipleSheets {
    return { sheets: () => this.importedSheets };
  }

  errors(): WithMultipleSheets {
    return { sheets: () => this.errorSheets };
  }

  // ====== Helper functions ======

  importedCells(
    columns: ContactImportColumn[],
    row: ExcelHeadedRow,
    contactId: string,
  ): ExcelExportCell[] {
    return columns.map(({ heading }) =>
      heading === 'contact_key'
        ? this.contactLink(contactId)
        : row[toCamelCase(heading)],
    );
  }

  // Only the other sheets' keys become linked ids: a failed Contacts row
  // keeps its key even when another row with the same key was imported.
  errorCells(
    columns: ContactImportColumn[],
    row: ExcelHeadedRow,
    sheetKey: ContactImportSheetKey,
  ): ExcelExportCell[] {
    return columns.map(({ heading }) => {
      const value = row[toCamelCase(heading)];
      if (heading !== 'contact_key' || sheetKey === 'contacts') return value;

      const contactId =
        value === null ? undefined : this.contactIdOf(String(value));
      return contactId ? this.contactLink(contactId) : value;
    });
  }

  contactLink(contactId: string): ExcelExportCell {
    if (!this.appUrl) return contactId;

    return {
      text: contactId,
      hyperlink: `${this.appUrl.replace(/\/+$/, '')}/contacts/${contactId}`,
    };
  }
}
