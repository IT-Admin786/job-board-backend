import ExcelJS from 'exceljs';

import { ExcelTypeEnum } from '@/shared/types';
import { ExcelReadError } from './assert-safe-xlsx';
import { CSV_SHEET_NAME, parseWorkbook } from './parse-workbook';

const LIMITS = {
  maxUnzippedBytes: 40 * 1024 * 1024,
  maxZipEntries: 200,
  timeoutMs: 60_000,
};

const parse = (file: Buffer) => parseWorkbook(file, LIMITS);

// The rows of a CSV file, read from `bytes`.
async function csvRows(bytes: Buffer) {
  const { type, workbook } = await parse(bytes);
  expect(type).toBe(ExcelTypeEnum.CSV);
  return workbook[CSV_SHEET_NAME];
}

describe('parseWorkbook (CSV)', () => {
  it('keeps every value as the text that was typed', async () => {
    const rows = await csvRows(
      Buffer.from('mobile,dob,active\n0412345678,1990-01-31,true\n'),
    );

    expect(rows).toEqual([
      ['mobile', 'dob', 'active'],
      ['0412345678', '1990-01-31', 'true'],
    ]);
  });

  it('reads Windows files: CRLF line endings and a UTF-8 BOM', async () => {
    const rows = await csvRows(
      Buffer.concat([
        Buffer.from('efbbbf', 'hex'),
        Buffer.from('first_name,city\r\nJosé,"Paris, FR"\r\n'),
      ]),
    );

    expect(rows).toEqual([
      ['first_name', 'city'],
      ['José', 'Paris, FR'],
    ]);
  });

  it('reads Windows-1252, which Excel on Windows saves CSV files in', async () => {
    // "José" in Windows-1252: é is the single byte 0xE9.
    const rows = await csvRows(
      Buffer.concat([
        Buffer.from('first_name\r\nJos'),
        Buffer.from([0xe9]),
        Buffer.from('\r\n'),
      ]),
    );

    expect(rows[1]).toEqual(['José']);
  });

  it('detects semicolon and tab separators', async () => {
    expect(await csvRows(Buffer.from('a;b\n1,5;2\n'))).toEqual([
      ['a', 'b'],
      ['1,5', '2'],
    ]);
    expect(await csvRows(Buffer.from('a\tb\nx\ty\n'))).toEqual([
      ['a', 'b'],
      ['x', 'y'],
    ]);
  });

  it('rejects old .xls files and binary data', async () => {
    const xls = Buffer.concat([
      Buffer.from('d0cf11e0a1b11ae1', 'hex'),
      Buffer.alloc(16),
    ]);

    await expect(parse(xls)).rejects.toThrow(
      new ExcelReadError(
        'Old .xls files are not supported. Save the file as .xlsx or .csv.',
      ),
    );
    await expect(parse(Buffer.from([0x00, 0x01, 0x02]))).rejects.toThrow(
      'The file is not a valid .xlsx or .csv file.',
    );
  });
});

describe('parseWorkbook (xlsx)', () => {
  it("reads a link cell as its text, e.g. a result file's contact_key", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Emails');
    sheet.addRow(['contact_key', 'email']);
    sheet.addRow([
      {
        text: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
        hyperlink:
          'https://admin.example.com/contacts/6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
      },
      'ann@example.com',
    ]);

    const { workbook: rows } = await parse(
      Buffer.from(await workbook.xlsx.writeBuffer()),
    );

    expect(rows.Emails).toEqual([
      ['contact_key', 'email'],
      ['6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b', 'ann@example.com'],
    ]);
  });
});
