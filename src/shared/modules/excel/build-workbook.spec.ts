import ExcelJS from 'exceljs';

import { ExcelTypeEnum, type ExcelWriteSheet } from '@/shared/types';
import { buildWorkbook } from './build-workbook';
import { CSV_SHEET_NAME, parseWorkbook } from './parse-workbook';

const sheet = (overrides: Partial<ExcelWriteSheet>): ExcelWriteSheet => ({
  title: 'Sheet1',
  headings: [],
  rows: [],
  columns: [],
  ...overrides,
});

// Builds the file and reads it back, sheet name -> rows.
async function roundTrip(type: ExcelTypeEnum, sheets: ExcelWriteSheet[]) {
  const file = await buildWorkbook({
    type,
    sheets,
    dateFormat: 'yyyy-mm-dd',
  });
  const { workbook } = await parseWorkbook(file, {
    maxUnzippedBytes: 40 * 1024 * 1024,
    maxZipEntries: 200,
    timeoutMs: 60_000,
  });
  return workbook;
}

describe('buildWorkbook', () => {
  const date = new Date('2026-01-31T00:00:00Z');

  describe('xlsx', () => {
    it('writes a link cell that opens its address', async () => {
      const file = await buildWorkbook({
        type: ExcelTypeEnum.XLSX,
        sheets: [
          sheet({
            title: 'Contacts',
            headings: ['contact_key'],
            rows: [
              [
                {
                  text: 'contact-1',
                  hyperlink: 'https://admin.example.com/contacts/contact-1',
                },
              ],
            ],
            columns: [{ width: 40 }],
          }),
        ],
        dateFormat: 'yyyy-mm-dd',
      });
      const excel = new ExcelJS.Workbook();
      await excel.xlsx.load(file as unknown as ArrayBuffer);

      const contactsSheet = excel.getWorksheet('Contacts');
      if (contactsSheet == null) {
        throw new Error('Contacts sheet is missing');
      }
      const linkCell = contactsSheet.getCell('A2');
      expect(linkCell.value).toEqual({
        text: 'contact-1',
        hyperlink: 'https://admin.example.com/contacts/contact-1',
      });
      expect(linkCell.font).toMatchObject({ underline: true });
    });

    it('writes headings and typed cells', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.XLSX, [
        sheet({
          title: 'People',
          headings: ['Name', 'Age', 'Joined', 'Note'],
          rows: [['Ann', 34, date, null]],
          columns: [{ width: 10 }, { width: 6 }, { width: 12 }, { width: 8 }],
        }),
      ]);

      expect(workbook.People).toEqual([
        ['Name', 'Age', 'Joined', 'Note'],
        ['Ann', 34, date],
      ]);
    });

    it('keeps a text column as text, leading zeros included', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.XLSX, [
        sheet({
          rows: [['0123456789', 4155550101]],
          columns: [
            { width: 12, format: '@' },
            { width: 12, format: '@' },
          ],
        }),
      ]);

      expect(workbook.Sheet1).toEqual([['0123456789', '4155550101']]);
    });

    it('writes text that looks like a formula as text', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.XLSX, [
        sheet({ rows: [['=1+1']] }),
      ]);

      expect(workbook.Sheet1).toEqual([['=1+1']]);
    });

    it('writes one sheet per entry, in order', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.XLSX, [
        sheet({ title: 'First', rows: [['a']] }),
        sheet({ title: 'Second', rows: [['b']] }),
      ]);

      expect(Object.keys(workbook)).toEqual(['First', 'Second']);
    });
  });

  describe('csv', () => {
    it('writes a link cell as its text', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.CSV, [
        sheet({
          headings: ['contact_key'],
          rows: [
            [{ text: 'contact-1', hyperlink: 'https://admin.example.com' }],
          ],
        }),
      ]);

      expect(workbook[CSV_SHEET_NAME]).toEqual([
        ['contact_key'],
        ['contact-1'],
      ]);
    });

    it('writes UTF-8 with a BOM and CRLF line endings', async () => {
      const file = await buildWorkbook({
        type: ExcelTypeEnum.CSV,
        sheets: [sheet({ headings: ['Name'], rows: [['José']] })],
        dateFormat: 'yyyy-mm-dd',
      });

      expect(file.subarray(0, 3)).toEqual(Buffer.from('efbbbf', 'hex'));
      expect(file.subarray(3).toString('utf8')).toBe('Name\r\nJosé');
    });

    it('writes values as text: dates, numbers and quoted commas', async () => {
      const workbook = await roundTrip(ExcelTypeEnum.CSV, [
        sheet({
          headings: ['Name', 'Joined', 'At', 'Score', 'Note'],
          rows: [
            ['Ann, Jr.', date, new Date('2026-01-31T10:20:00Z'), 3.5, null],
          ],
        }),
      ]);

      expect(workbook[CSV_SHEET_NAME]).toEqual([
        ['Name', 'Joined', 'At', 'Score', 'Note'],
        ['Ann, Jr.', '2026-01-31', '2026-01-31 10:20:00', '3.5', ''],
      ]);
    });

    it("escapes text Excel would run as a formula with a leading '", async () => {
      const workbook = await roundTrip(ExcelTypeEnum.CSV, [
        sheet({
          rows: [['=HYPERLINK("http://x")', '+1', '-2', '@cmd', 'safe', -3]],
        }),
      ]);

      expect(workbook[CSV_SHEET_NAME]).toEqual([
        ['\'=HYPERLINK("http://x")', "'+1", "'-2", "'@cmd", 'safe', '-3'],
      ]);
    });
  });
});
