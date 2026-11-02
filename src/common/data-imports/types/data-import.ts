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

// Counts per table, e.g. { emails: { inFile: 120, inserted: 100 } }.
export type DataImportSummary = Record<string, Record<string, number>>;

export interface DataImportResult {
  totalRows: number;
  issues: DataImportIssue[];
  summary: DataImportSummary;
}

// Writes the rows of an uploaded file into its tables (see
// ContactsImporter). Throws an HttpException with a user-safe message
// when the whole file is rejected.
export interface DataImporter {
  process(file: Buffer): Promise<DataImportResult>;
}
