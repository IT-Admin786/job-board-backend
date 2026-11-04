import { setImmediate } from 'node:timers/promises';
import {
  Injectable,
  StreamableFile,
  UnprocessableEntityException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';

import {
  CSV_MIME_TYPE,
  EXCEL_EXPORT_CHUNK_SIZE,
  EXCEL_VALIDATION_CHUNK_SIZE,
  EXCEL_WRITE_LIMITS,
  XLSX_MIME_TYPE,
} from '@/shared/constants';
import {
  ExcelTypeEnum,
  type ExcelCellValue,
  type ExcelExportCell,
  type ExcelHeadedRow,
  type ExcelRow,
  type ExcelRowFailure,
  type ExcelWorkbook,
  type ExcelWriteCell,
  type ExcelWriteSheet,
  type FromArray,
  type FromQuery,
  type SkipsOnFailure,
  type SkipsUnknownSheets,
  type ToCollection,
  type WithColumnFormatting,
  type WithColumnWidths,
  type WithHeadedRows,
  type WithHeadingRow,
  type WithHeadings,
  type WithMapping,
  type WithMaxRows,
  type WithMultipleSheets,
  type WithTitle,
  type WithValidation,
} from '@/shared/types';
import { excelColumnLetter, toCamelCase, toSnakeCase } from '@/shared/utils';
import { readWorkbook } from './read-workbook';
import { writeWorkbook } from './write-workbook';

@Injectable()
export class ExcelService {
  // Reads `file` and passes its rows to `importable`, according to the
  // concerns it implements (see '@/shared/types/excel-import'):
  //
  //   const contactsImport = new ContactsImport();
  //   await excelService.import(contactsImport, file.buffer);
  //
  // The file may be .xlsx or .csv (told by its content). Throws
  // UnprocessableEntityException with a user-safe message when the file
  // can't be imported.
  async import(importable: object, file: Buffer): Promise<void> {
    const { type, workbook } = await readWorkbook(file);
    const sheets = this.sheetsOf(importable, workbook);
    // A CSV file has one sheet: it is the import's first sheet.
    const fileSheets =
      type === ExcelTypeEnum.CSV
        ? this.asFirstSheet(workbook, sheets)
        : workbook;

    for (const [sheetName, sheetImport] of Object.entries(sheets)) {
      const rows = this.findSheet(fileSheets, sheetName);

      if (rows) {
        await this.importSheet(sheetImport, sheetName, rows);
      } else if (skipsUnknownSheets(importable)) {
        importable.onUnknownSheet(sheetName);
      } else {
        throw new UnprocessableEntityException(
          `The file has no "${sheetName}" sheet.`,
        );
      }
    }
  }

  // Builds the file of `exportable`, according to the concerns it
  // implements (see '@/shared/types/excel-export'), and returns it as a
  // download for a controller to return:
  //
  //   return this.excelService.download(new ContactsExport(contacts), 'contacts.xlsx');
  //
  // The file name's extension picks the format: .csv for CSV, otherwise
  // .xlsx (added when missing). Throws UnprocessableEntityException when
  // there are more rows than EXCEL_WRITE_LIMITS allows.
  async download(exportable: object, fileName: string) {
    const isCsv = fileName.toLowerCase().endsWith('.csv');
    const type = isCsv ? ExcelTypeEnum.CSV : ExcelTypeEnum.XLSX;
    const name =
      isCsv || fileName.toLowerCase().endsWith('.xlsx')
        ? fileName
        : `${fileName}.xlsx`;
    const file = await this.raw(exportable, type);

    return this.downloadFile(file, name);
  }

  // A file built earlier by raw() as a download, e.g. one stored in the
  // database. The extension of `fileName` (.csv or .xlsx) gives its type.
  downloadFile(file: Buffer, fileName: string) {
    const isCsv = fileName.toLowerCase().endsWith('.csv');

    return new StreamableFile(file, {
      type: isCsv ? `${CSV_MIME_TYPE}; charset=utf-8` : XLSX_MIME_TYPE,
      disposition: attachmentDisposition(fileName),
      length: file.length,
    });
  }

  // Same as download(), but returns the file's bytes, e.g. to store it with
  // FileUploadService or attach it to an email.
  async raw(
    exportable: object,
    type: ExcelTypeEnum = ExcelTypeEnum.XLSX,
  ): Promise<Buffer> {
    const exportSheets = this.exportSheetsOf(exportable);
    if (type === ExcelTypeEnum.CSV && exportSheets.length > 1) {
      throw new Error(
        `A CSV file has one sheet, but this export has ${exportSheets.length}. Export it as .xlsx.`,
      );
    }

    const sheets: ExcelWriteSheet[] = [];
    let rowsLeft = EXCEL_WRITE_LIMITS.maxRows;

    for (const [title, sheetExport] of exportSheets) {
      const items = await this.exportItemsOf(sheetExport, rowsLeft);
      rowsLeft -= items.length;
      sheets.push(await this.toWriteSheet(sheetExport, title, items));
    }

    return writeWorkbook(sheets, type);
  }

  // ====== Helper functions ======

  // Without WithMultipleSheets the whole import is for the first sheet.
  private sheetsOf(importable: object, workbook: ExcelWorkbook) {
    if (withMultipleSheets(importable)) return importable.sheets();

    const [firstSheet] = Object.keys(workbook);
    return firstSheet ? { [firstSheet]: importable } : {};
  }

  // The single sheet of a CSV file, under the name of the import's first
  // sheet; the import's other sheets are then missing.
  private asFirstSheet(
    workbook: ExcelWorkbook,
    sheets: Record<string, object>,
  ): ExcelWorkbook {
    const [firstSheet] = Object.keys(sheets);
    const [rows] = Object.values(workbook);

    return firstSheet && rows ? { [firstSheet]: rows } : {};
  }

  // Sheet names match ignoring case and surrounding spaces.
  private findSheet(workbook: ExcelWorkbook, sheetName: string) {
    const name = sheetName.trim().toLowerCase();
    const match = Object.keys(workbook).find(
      (key) => key.trim().toLowerCase() === name,
    );

    return match ? workbook[match] : undefined;
  }

  private async importSheet(
    sheetImport: object,
    sheetName: string,
    sheetRows: ExcelRow[],
  ) {
    let rows: object[] = withHeadingRow(sheetImport)
      ? this.toHeadedRows(sheetRows, sheetImport.headingRow(), sheetName)
      : sheetRows;

    if (withMaxRows(sheetImport) && rows.length > sheetImport.maxRows()) {
      throw new UnprocessableEntityException(
        `The ${sheetName} sheet has ${rows.length} rows; the limit is ${sheetImport.maxRows()}.`,
      );
    }

    if (withHeadingRow(sheetImport) && withHeadedRows(sheetImport)) {
      sheetImport.headedRows(rows as ExcelHeadedRow[]);
    }

    if (withValidation(sheetImport)) {
      const { valid, failures } = await this.validateRows(
        rows as ExcelHeadedRow[],
        sheetImport.rowDto(),
      );

      if (failures.length > 0) {
        if (!skipsOnFailure(sheetImport)) {
          const [{ row, errors }] = failures;
          throw new UnprocessableEntityException(
            `${sheetName} row ${row}: ${errors.join(' ')}`,
          );
        }

        sheetImport.onFailure(...failures);
      }
      rows = valid;
    }

    if (toCollection(sheetImport)) {
      await sheetImport.collection(rows);
    }
  }

  // Turns every row below the heading row into an object keyed by heading.
  // Empty rows are left out.
  private toHeadedRows(
    sheetRows: ExcelRow[],
    headingRow: number,
    sheetName: string,
  ): ExcelHeadedRow[] {
    const headings = (sheetRows[headingRow - 1] ?? []).map(formatHeading);

    const seen = new Set<string>();
    for (const heading of headings) {
      if (heading && seen.has(heading)) {
        throw new UnprocessableEntityException(
          `The ${sheetName} sheet has the column "${toSnakeCase(heading)}" more than once.`,
        );
      }
      seen.add(heading);
    }

    const rows: ExcelHeadedRow[] = [];

    sheetRows.slice(headingRow).forEach((cells, index) => {
      const row = { rowNumber: headingRow + index + 1 } as ExcelHeadedRow;
      let isEmpty = true;

      headings.forEach((heading, column) => {
        const value = cleanCell(cells[column]);
        if (!heading || value === null) return;

        row[heading] = value;
        isEmpty = false;
      });

      if (!isEmpty) rows.push(row);
    });

    return rows;
  }

  // Validates the rows in chunks, letting other requests run in between,
  // since a large sheet takes seconds to validate.
  private async validateRows<Row extends object>(
    rows: ExcelHeadedRow[],
    rowDto: new () => Row,
  ) {
    const valid: Row[] = [];
    const failures: ExcelRowFailure[] = [];

    for (const [index, row] of rows.entries()) {
      if (index > 0 && index % EXCEL_VALIDATION_CHUNK_SIZE === 0) {
        await setImmediate();
      }

      const instance = plainToInstance(rowDto, row);
      // One message per cell is enough to fix it.
      const errors = await validate(instance, { stopAtFirstError: true });

      if (errors.length === 0) {
        valid.push(instance);
      } else {
        failures.push(...errors.map((error) => toFailure(error, row)));
      }
    }

    return { valid, failures };
  }

  // ====== Export helpers ======

  // Sheet name -> export. Without WithMultipleSheets the export is the only
  // sheet, named by WithTitle.
  private exportSheetsOf(exportable: object): [string, object][] {
    if (withMultipleSheets(exportable)) {
      return Object.entries(exportable.sheets());
    }

    return [
      [withTitle(exportable) ? exportable.title() : 'Sheet1', exportable],
    ];
  }

  // The items of the sheet. Fails when there are more than `rowsLeft`, the
  // rows the file still has room for.
  private async exportItemsOf(sheetExport: object, rowsLeft: number) {
    if (fromQuery(sheetExport)) {
      const query = sheetExport.query();
      const count = await query.getCount();
      assertRowsFit(count, rowsLeft);

      const items: unknown[] = [];
      for (let offset = 0; offset < count; offset += EXCEL_EXPORT_CHUNK_SIZE) {
        items.push(
          ...(await query
            .clone()
            .skip(offset)
            .take(EXCEL_EXPORT_CHUNK_SIZE)
            .getMany()),
        );
      }
      return items;
    }

    if (fromArray(sheetExport)) {
      const items = await sheetExport.array();
      assertRowsFit(items.length, rowsLeft);
      return items;
    }

    // A sheet with only headings, e.g. a template.
    return [];
  }

  // Maps the items to rows of cells, and sizes and formats the columns.
  private async toWriteSheet(
    sheetExport: object,
    title: string,
    items: unknown[],
  ): Promise<ExcelWriteSheet> {
    const headings = withHeadings(sheetExport) ? sheetExport.headings() : [];
    const rows: ExcelWriteCell[][] = [];

    for (const [index, item] of items.entries()) {
      // Mapping 25,000 rows takes a while; let other requests run.
      if (index > 0 && index % EXCEL_EXPORT_CHUNK_SIZE === 0) {
        await setImmediate();
      }

      const cells = withMapping(sheetExport)
        ? sheetExport.map(item)
        : (item as ExcelExportCell[]);
      rows.push(cells.map(toCellValue));
    }

    const widths = withColumnWidths(sheetExport)
      ? sheetExport.columnWidths()
      : {};
    const formats = withColumnFormatting(sheetExport)
      ? sheetExport.columnFormats()
      : {};
    const columnCount = rows.reduce(
      (count, row) => Math.max(count, row.length),
      headings.length,
    );

    const columns = Array.from({ length: columnCount }, (_, column) => {
      const letter = excelColumnLetter(column);
      return {
        width: widths[letter] ?? autoWidth(headings[column], rows, column),
        format: formats[letter],
      };
    });

    return { title: sheetTitle(title), headings, rows, columns };
  }
}

// ====== Concern checks ======
// TypeScript interfaces don't exist at runtime, so an import implements a
// concern when it has the concern's method.

const withMultipleSheets = (value: object): value is WithMultipleSheets =>
  'sheets' in value;

const skipsUnknownSheets = (value: object): value is SkipsUnknownSheets =>
  'onUnknownSheet' in value;

const withHeadingRow = (value: object): value is WithHeadingRow =>
  'headingRow' in value;

const withValidation = (value: object): value is WithValidation<object> =>
  'rowDto' in value;

const withHeadedRows = (value: object): value is WithHeadedRows =>
  'headedRows' in value;

const skipsOnFailure = (value: object): value is SkipsOnFailure =>
  'onFailure' in value;

const withMaxRows = (value: object): value is WithMaxRows => 'maxRows' in value;

const toCollection = (value: object): value is ToCollection<object> =>
  'collection' in value;

const fromArray = (value: object): value is FromArray<unknown> =>
  'array' in value;

const fromQuery = (value: object): value is FromQuery<object> =>
  'query' in value;

const withHeadings = (value: object): value is WithHeadings =>
  'headings' in value;

const withMapping = (value: object): value is WithMapping<unknown> =>
  'map' in value;

const withTitle = (value: object): value is WithTitle => 'title' in value;

const withColumnWidths = (value: object): value is WithColumnWidths =>
  'columnWidths' in value;

const withColumnFormatting = (value: object): value is WithColumnFormatting =>
  'columnFormats' in value;

// ====== Cell helpers ======

// "First Name", "first-name" and "first_name" all become firstName.
// Headings that are Object.prototype keys ("constructor") are ignored, so a
// heading can never overwrite something a row object inherits.
function formatHeading(value: ExcelCellValue | undefined) {
  const heading = toCamelCase(
    String(value ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, ''),
  );

  return heading in Object.prototype ? '' : heading;
}

// Trims text and turns an empty cell into null.
function cleanCell(value: ExcelCellValue | undefined): ExcelCellValue {
  if (typeof value !== 'string') return value ?? null;

  const text = value
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .trim();

  return text === '' ? null : text;
}

// Messages name the column as it is in the file (first_name) rather than the
// DTO property (firstName).
function toFailure(error: ValidationError, row: ExcelHeadedRow) {
  const attribute = toSnakeCase(error.property);
  const { rowNumber, ...values } = row;

  return {
    row: rowNumber,
    attribute,
    errors: Object.values(error.constraints ?? {}).map((message) =>
      message.replace(error.property, attribute),
    ),
    values,
  } satisfies ExcelRowFailure;
}

// ====== Export helpers ======

function assertRowsFit(count: number, rowsLeft: number) {
  if (count > rowsLeft) {
    throw new UnprocessableEntityException(
      `The export has more than ${EXCEL_WRITE_LIMITS.maxRows} rows. Narrow the filters and try again.`,
    );
  }
}

// What is written to the cell. Booleans become Yes / No, the way imports
// read them back; values that can't be shown become empty cells.
function toCellValue(value: ExcelExportCell): ExcelWriteCell {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  return value;
}

// Wide enough for the longest value in the column, within 8 to 60
// characters.
function autoWidth(
  heading: string | undefined,
  rows: ExcelWriteCell[][],
  column: number,
) {
  let longest = heading?.length ?? 0;

  for (const row of rows) {
    const value = row[column];
    const length =
      value instanceof Date
        ? 10
        : value === null || value === undefined
          ? 0
          : typeof value === 'object'
            ? value.text.length
            : String(value).length;
    longest = Math.max(longest, length);
  }

  return Math.min(Math.max(longest + 2, 8), 60);
}

// Excel sheet names are at most 31 characters, without : \ / ? * [ ].
function sheetTitle(title: string) {
  const cleaned = title
    .replace(/[:\\/?*[\]]/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || 'Sheet1';
}

// "attachment" with the file name; the plain filename is for old clients,
// filename* keeps non-English characters.
function attachmentDisposition(name: string) {
  const asciiName = name.replace(/[^\x20-\x7e]|["\\]/g, '_');

  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
