import type { CONTACT_IMPORT_SHEETS } from '@/common/data-imports/importers/contacts/constants';

export interface ContactImportColumn {
  heading: string;
  // "Yes", or when the column is required, e.g. "For employers".
  required?: string;
  format: string;
  example?: string;
  // Formatted as Text in Excel, so leading zeros survive.
  text?: boolean;
}

export type ContactImportSheetKey = keyof typeof CONTACT_IMPORT_SHEETS;
