// Types shared by Excel imports and exports. Import types are in
// excel-import.ts, export types in excel-export.ts.
//
// An import or export is a plain class that implements the concerns it
// needs, like an import or export class in Laravel Excel.
// ExcelService.import() and ExcelService.download() call it according to
// them.

// The file formats the Excel module reads and writes.
export enum ExcelTypeEnum {
  XLSX = 'xlsx',
  CSV = 'csv',
}

export type ExcelCellValue = string | number | boolean | Date | null;

export type ExcelRow = ExcelCellValue[];

// Sheet name -> rows, exactly as they are in the file.
export type ExcelWorkbook = Record<string, ExcelRow[]>;

// What a worker thread of the Excel module posts back.
export type ExcelWorkerResponse<Result> =
  { ok: true; result: Result } | { ok: false; message: string };

// ====== Concerns ======

// One import or export per sheet, by sheet name.
export interface WithMultipleSheets {
  sheets(): Record<string, object>;
}
