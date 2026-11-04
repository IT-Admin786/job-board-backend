import ExcelJS from 'exceljs';

// From the files, not the '@/shared/types' barrel: this runs in the worker.
import { ExcelTypeEnum, type ExcelCellValue } from '@/shared/types/excel';
import type {
  ExcelWriteCell,
  ExcelWriteRequest,
  ExcelWriteSheet,
} from '@/shared/types/excel-export';

// Text Excel would run as a formula when it opens a CSV file.
const FORMULA_START = /^[=+\-@\t\r]/;

// Builds the .xlsx or .csv file of the sheets ExcelService prepared. The
// only place the library is used for writing; runs in the write worker.
export function buildWorkbook(request: ExcelWriteRequest): Promise<Buffer> {
  return request.type === ExcelTypeEnum.CSV
    ? buildCsv(request.sheets[0])
    : buildXlsx(request);
}

async function buildXlsx({ sheets, dateFormat }: ExcelWriteRequest) {
  const workbook = new ExcelJS.Workbook();

  for (const { title, headings, rows, columns } of sheets) {
    const worksheet = workbook.addWorksheet(title, {
      // Keeps the heading row in view while scrolling.
      views: headings.length > 0 ? [{ state: 'frozen', ySplit: 1 }] : [],
    });

    // Set before adding rows, so every cell of a column gets its format.
    worksheet.columns = columns.map(({ width, format }) => ({
      width,
      style: format ? { numFmt: format } : {},
    }));

    if (headings.length > 0) {
      worksheet.addRow(headings).font = { bold: true };
    }

    for (const cells of rows) {
      const row = worksheet.addRow(
        cells.map((value, column) =>
          columns[column]?.format === '@' && !isHyperlink(value)
            ? toText(value)
            : value,
        ),
      );

      row.eachCell((cell, column) => {
        // A date in a column without a format would show as a plain number.
        if (cell.value instanceof Date && !cell.numFmt) {
          cell.numFmt = dateFormat;
        }
        // Styled like a link, as Excel does for links typed in.
        if (isHyperlink(cells[column - 1])) {
          cell.font = { color: { argb: 'FF0563C1' }, underline: true };
        }
      });
    }
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

// A CSV file has one sheet and no formatting. It is written for Excel on
// both Windows and Linux: UTF-8 with a BOM (without it, Excel on Windows
// garbles accents) and CRLF line endings.
async function buildCsv({ headings, rows }: ExcelWriteSheet) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet();

  if (headings.length > 0) worksheet.addRow(headings.map(toCsvText));
  for (const cells of rows) worksheet.addRow(cells.map(toCsvText));

  return Buffer.from(
    await workbook.csv.writeBuffer({
      map: (value: string) => value,
      formatterOptions: { writeBOM: true, rowDelimiter: '\r\n' },
    }),
  );
}

function isHyperlink(
  value: ExcelWriteCell | undefined,
): value is Exclude<ExcelWriteCell, ExcelCellValue> {
  return (
    typeof value === 'object' && value !== null && !(value instanceof Date)
  );
}

// A cell of a text ('@') column: numbers and dates as text too, so Excel
// keeps leading zeros and long digits.
function toText(value: ExcelCellValue) {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

// A CSV cell. Text that Excel would run as a formula gets a leading ',
// which Excel shows as plain text (OWASP's CSV injection advice).
function toCsvText(value: ExcelWriteCell): string {
  if (value === null) return '';
  if (isHyperlink(value)) return toCsvText(value.text);
  if (value instanceof Date) return formatDate(value);
  if (typeof value !== 'string') return String(value);

  return FORMULA_START.test(value) ? `'${value}` : value;
}

// 2026-01-31, or 2026-01-31 10:20:00 when it has a time (UTC).
function formatDate(date: Date) {
  const [day, time] = date.toISOString().slice(0, 19).split('T');
  return time === '00:00:00' ? day : `${day} ${time}`;
}
