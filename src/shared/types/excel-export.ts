import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

import type { ExcelCellValue, ExcelTypeEnum } from './excel';

// A cell showing `text` that opens `hyperlink` when clicked. Written as
// plain text in a CSV file.
export interface ExcelHyperlink {
  text: string;
  hyperlink: string;
}

// A value an export may put in a cell. Booleans are written as Yes / No.
export type ExcelExportCell =
  string | number | boolean | Date | ExcelHyperlink | null | undefined;

// A cell as sent to the write worker.
export type ExcelWriteCell = ExcelCellValue | ExcelHyperlink;

// One sheet of a file being written, as sent to the write worker.
export interface ExcelWriteSheet {
  title: string;
  headings: string[];
  rows: ExcelWriteCell[][];
  // One per column: width in characters, and an Excel number format such as
  // 'yyyy-mm-dd' or '@' (text).
  columns: { width: number; format?: string }[];
}

export interface ExcelWriteRequest {
  type: ExcelTypeEnum;
  sheets: ExcelWriteSheet[];
  // Format of date cells in columns without their own format.
  dateFormat: string;
}

// ====== Concerns ======

// The items to export, already loaded.
export interface FromArray<Item> {
  array(): Item[] | Promise<Item[]>;
}

// The items to export, loaded by the query in chunks. Give the query an
// orderBy so the chunks don't overlap.
export interface FromQuery<Item extends ObjectLiteral> {
  query(): SelectQueryBuilder<Item>;
}

// The heading row: bold, and frozen while scrolling.
export interface WithHeadings {
  headings(): string[];
}

// Turns one item into the cells of its row. Without it, an item must
// already be an array of cells.
export interface WithMapping<Item> {
  map(item: Item): ExcelExportCell[];
}

// The sheet name of a single-sheet export ("Sheet1" without it).
export interface WithTitle {
  title(): string;
}

// Width in characters by column letter, e.g. { A: 20, C: 40 }. Other
// columns are sized to their content.
export interface WithColumnWidths {
  columnWidths(): Record<string, number>;
}

// Excel number format by column letter, e.g. { D: 'yyyy-mm-dd', E: '@' }.
// '@' keeps values as text, so phone numbers keep their leading zeros.
export interface WithColumnFormatting {
  columnFormats(): Record<string, string>;
}
