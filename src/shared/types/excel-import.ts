import type { ClassConstructor } from 'class-transformer';

import type { ExcelCellValue, ExcelTypeEnum, ExcelWorkbook } from './excel';

// A row read with WithHeadingRow: column heading (camelCase) -> cell value.
export type ExcelHeadedRow = Record<string, ExcelCellValue> & {
  rowNumber: number;
};

export interface ExcelReadLimits {
  // Total size of every file inside the .xlsx (a zip) once unzipped.
  maxUnzippedBytes: number;
  maxZipEntries: number;
  timeoutMs: number;
}

export interface ExcelReadRequest {
  buffer: ArrayBuffer;
  limits: ExcelReadLimits;
}

// What the read worker found: the file's format and its sheets. A CSV file
// has a single sheet.
export interface ExcelReadResult {
  type: ExcelTypeEnum;
  workbook: ExcelWorkbook;
}

// One invalid cell of a row that failed validation.
export interface ExcelRowFailure {
  row: number;
  // The column heading, e.g. first_name.
  attribute: string;
  errors: string[];
  // The whole row as it was read.
  values: Record<string, ExcelCellValue>;
}

// ====== Concerns ======

// Called for a sheet from sheets() that is missing in the file, instead of
// failing the import.
export interface SkipsUnknownSheets {
  onUnknownSheet(sheetName: string): void;
}

// Row `headingRow()` holds the column headings; every row after it is read
// as an object keyed by its heading in camelCase ("First Name" -> firstName).
export interface WithHeadingRow {
  headingRow(): number;
}

// Each row is validated against a class-validator DTO (needs
// WithHeadingRow). An invalid row fails the import, unless the import also
// implements SkipsOnFailure.
export interface WithValidation<Row extends object> {
  rowDto(): ClassConstructor<Row>;
}

// Receives every row of the sheet as it was read, valid or not, before
// validation (needs WithHeadingRow), e.g. to write rows back to a file.
export interface WithHeadedRows {
  headedRows(rows: ExcelHeadedRow[]): void;
}

// Receives the failures of invalid rows; those rows are left out.
export interface SkipsOnFailure {
  onFailure(...failures: ExcelRowFailure[]): void;
}

// A sheet with more rows than this fails the import.
export interface WithMaxRows {
  maxRows(): number;
}

// Receives all the (valid) rows of the sheet at once.
export interface ToCollection<Row> {
  collection(rows: Row[]): void | Promise<void>;
}
