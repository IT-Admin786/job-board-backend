import type {
  ExcelExportCell,
  FromArray,
  WithColumnWidths,
  WithHeadings,
} from '@/shared/types';
import {
  CONTACT_IMPORT_COLUMNS,
  CONTACT_IMPORT_LIMITS,
  CONTACT_IMPORT_SHEETS,
} from './constants';

// How to fill the contacts workbook, then every column of every sheet. The
// import ignores this sheet.
export class ContactImportInstructionsSheet
  implements FromArray<ExcelExportCell[]>, WithHeadings, WithColumnWidths
{
  headings() {
    return ['Contact import - how to fill this workbook'];
  }

  array(): ExcelExportCell[][] {
    const sheetNames = Object.values(CONTACT_IMPORT_SHEETS);
    const notes = [
      `Fill the ${sheetNames.length} tabs (${sheetNames.join(', ')}). Keep the tab names and the header row as they are; the column order does not matter.`,
      'contact_key links the tabs: give each person a unique key in Contacts (e.g. C001) and use the same key on their rows in the other tabs. A person can have any number of rows in the other tabs.',
      'Every contact needs at least one email, phone or LinkedIn URL - they are used to find people who already exist.',
      `At most ${CONTACT_IMPORT_LIMITS.maxContacts} contacts and ${CONTACT_IMPORT_LIMITS.maxRowsPerSheet} rows per tab per file; the file must be .xlsx (not .xls, .xlsm or .csv) and at most ${CONTACT_IMPORT_LIMITS.maxFileSize / 1024 / 1024} MB.`,
      'The Required column below lists the required columns. school_name in Contacts is required when role is employer.',
      'The phone and zip code columns are formatted as Text, so Excel keeps leading zeros.',
      'Existing contacts (matched by email, phone or LinkedIn URL) only have their empty fields filled in; their rows in the other tabs are added if new.',
      'This Instructions tab can stay in the file; the import ignores it.',
    ];

    const columns = Object.entries(CONTACT_IMPORT_COLUMNS).flatMap(
      ([sheetKey, sheetColumns]) =>
        sheetColumns.map((column) => [
          CONTACT_IMPORT_SHEETS[sheetKey as keyof typeof CONTACT_IMPORT_SHEETS],
          column.heading,
          column.required,
          column.format,
          column.example,
        ]),
    );

    return [
      ...notes.map((note) => [note]),
      [],
      ['Tab', 'Column', 'Required', 'Format', 'Example'],
      ...columns,
    ];
  }

  columnWidths() {
    return { A: 18, B: 26, C: 14, D: 60, E: 34 };
  }
}
