import { Readable } from 'node:stream';
import ExcelJS from 'exceljs';

// From the files, not the '@/shared/types' barrel: this runs in the worker.
import {
  ExcelTypeEnum,
  type ExcelCellValue,
  type ExcelWorkbook,
} from '@/shared/types/excel';
import type {
  ExcelReadLimits,
  ExcelReadResult,
} from '@/shared/types/excel-import';
import { assertSafeXlsx, ExcelReadError } from './assert-safe-xlsx';

// An .xlsx file is a zip; an old .xls file is an OLE compound file.
const ZIP_SIGNATURE = Buffer.from('504b0304', 'hex');
const COMPOUND_FILE_SIGNATURE = Buffer.from('d0cf11e0a1b11ae1', 'hex');
const UTF8_BOM = Buffer.from('efbbbf', 'hex');
const UTF16LE_BOM = Buffer.from('fffe', 'hex');

// The name of the single sheet of a CSV file.
export const CSV_SHEET_NAME = 'Sheet1';

// Reads an .xlsx or .csv file into sheet name -> rows of cells. The format
// is told by the file's content, not its name. The only place the parser
// library is used for reading; runs in the read worker.
export async function parseWorkbook(
  file: Buffer,
  limits: ExcelReadLimits,
): Promise<ExcelReadResult> {
  if (startsWith(file, ZIP_SIGNATURE)) {
    assertSafeXlsx(file, limits);
    return { type: ExcelTypeEnum.XLSX, workbook: await readXlsx(file) };
  }

  if (startsWith(file, COMPOUND_FILE_SIGNATURE)) {
    throw new ExcelReadError(
      'Old .xls files are not supported. Save the file as .xlsx or .csv.',
    );
  }

  return { type: ExcelTypeEnum.CSV, workbook: await readCsv(file) };
}

async function readXlsx(file: Buffer): Promise<ExcelWorkbook> {
  const workbook = new ExcelJS.Workbook();
  // ExcelJS declares its own global `Buffer` type, which clashes with
  // Node's; at runtime it takes a Node Buffer.
  await workbook.xlsx.load(
    file as unknown as Parameters<typeof workbook.xlsx.load>[0],
  );

  const sheets: ExcelWorkbook = {};
  for (const worksheet of workbook.worksheets) {
    sheets[worksheet.name] = toRows(worksheet);
  }
  return sheets;
}

async function readCsv(file: Buffer): Promise<ExcelWorkbook> {
  const text = decodeText(file);
  if (text.includes('\0')) {
    throw new ExcelReadError('The file is not a valid .xlsx or .csv file.');
  }

  const workbook = new ExcelJS.Workbook();
  const worksheet = await workbook.csv.read(Readable.from([text]), {
    // Every value stays the text that was typed. ExcelJS would otherwise
    // turn "0412345678" into the number 412345678 and guess at dates; the
    // row DTOs convert values themselves.
    map: (value: string) => value,
    parserOptions: { delimiter: detectDelimiter(text) },
  });

  return { [CSV_SHEET_NAME]: toRows(worksheet) };
}

// Every row of the sheet as an array of cells, empty rows and cells
// included, so row and column positions match the file.
function toRows(worksheet: ExcelJS.Worksheet): ExcelCellValue[][] {
  return Array.from({ length: worksheet.rowCount }, (_, rowIndex) => {
    const row = worksheet.getRow(rowIndex + 1);

    return Array.from({ length: row.cellCount }, (_, column) =>
      toCellValue(row.getCell(column + 1).value),
    );
  });
}

// What a cell shows: the text of rich text and links, the last calculated
// result of a formula, and nothing for an error such as #N/A.
function toCellValue(value: ExcelJS.CellValue): ExcelCellValue {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object' || value instanceof Date) return value;

  if ('richText' in value) {
    return value.richText.map(({ text }) => text).join('');
  }
  if ('hyperlink' in value) return value.text;
  if ('formula' in value || 'sharedFormula' in value) {
    return toCellValue(value.result ?? null);
  }
  return null;
}

// UTF-8 (with or without a BOM) and UTF-16 are read as such. Anything else
// is taken to be Windows-1252, which Excel on Windows uses for
// "CSV (Comma delimited)", so "José" isn't garbled.
function decodeText(file: Buffer) {
  if (startsWith(file, UTF16LE_BOM)) {
    return new TextDecoder('utf-16le').decode(file.subarray(2));
  }

  const bytes = startsWith(file, UTF8_BOM) ? file.subarray(3) : file;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

// The separator used most in the first line, quoted text aside: a comma,
// a semicolon (Excel in many European locales) or a tab.
function detectDelimiter(text: string) {
  const firstLine = text.split(/\r\n|\n|\r/, 1)[0].replace(/"[^"]*"/g, '');
  const count = (delimiter: string) => firstLine.split(delimiter).length - 1;

  return [',', ';', '\t'].reduce((best, delimiter) =>
    count(delimiter) > count(best) ? delimiter : best,
  );
}

function startsWith(file: Buffer, signature: Buffer) {
  return file.subarray(0, signature.length).equals(signature);
}
