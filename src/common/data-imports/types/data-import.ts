// One problem found in an uploaded file. `row` is the Excel row number
// (1 = heading row) so the data team can find it.
export interface DataImportIssue {
  sheet: string;
  row: number;
  column?: string;
  // The row's key column, e.g. contact_key.
  key?: string;
  message: string;
}

// Counts per sheet, e.g. { emails: { inFile: 120, created: 100, skipped: 20 } }.
// skipped is the number of the sheet's rows in the error file.
export type DataImportSummary = Record<string, Record<string, number>>;

// A result file of an import and how many rows it has.
export interface DataImportFile {
  file: Buffer;
  rows: number;
}

export interface DataImportResult {
  totalRows: number;
  issues: DataImportIssue[];
  summary: DataImportSummary;
  // The rows that were imported, linked to their records; null when none.
  importedFile: DataImportFile | null;
  // The rows that were not imported, with why; null when none.
  errorFile: DataImportFile | null;
}

export interface DataImportContext {
  // Base URL of the admin app the file was uploaded from, for links to the
  // imported records; null when unknown, and the files then have no links.
  appUrl: string | null;
}

// Writes the rows of an uploaded file into its tables (see
// ContactsImporter). Throws an HttpException with a user-safe message
// when the whole file is rejected.
export interface DataImporter {
  process(file: Buffer, context: DataImportContext): Promise<DataImportResult>;
}
