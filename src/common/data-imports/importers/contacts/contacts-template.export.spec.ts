import { getMetadataStorage } from 'class-validator';

import type { ContactImportSheetKey } from '@/common/data-imports/types';
import { ExcelService } from '@/shared/modules/excel/excel.service';
import { writeWorkbook } from '@/shared/modules/excel/write-workbook';
import { ExcelTypeEnum } from '@/shared/types';
import { toCamelCase } from '@/shared/utils';
import {
  CONTACT_IMPORT_COLUMNS,
  CONTACT_IMPORT_INSTRUCTIONS_SHEET,
  CONTACT_IMPORT_SHEETS,
} from './constants';
import { ContactsTemplateExport } from './contacts-template.export';
import { ContactsImport } from './contacts.import';

jest.mock('@/shared/modules/excel/write-workbook');

const sheetKeys = Object.keys(CONTACT_IMPORT_SHEETS) as ContactImportSheetKey[];

// The properties the sheet's row DTO validates, i.e. the columns it reads.
function dtoProperties(key: ContactImportSheetKey) {
  const dto = new ContactsImport()[key].rowDto();
  const metadata = getMetadataStorage().getTargetValidationMetadatas(
    dto,
    '',
    true,
    false,
  );

  return new Set(metadata.map(({ propertyName }) => propertyName));
}

describe('ContactsTemplateExport', () => {
  beforeEach(() => {
    jest.mocked(writeWorkbook).mockReset();
    jest.mocked(writeWorkbook).mockResolvedValue(Buffer.from('xlsx'));
  });

  it.each(sheetKeys)('has exactly the columns the %s DTO reads', (key) => {
    const columns = CONTACT_IMPORT_COLUMNS[key].map(({ heading }) =>
      toCamelCase(heading),
    );

    expect(new Set(columns)).toEqual(dtoProperties(key));
    expect(columns).toHaveLength(new Set(columns).size);
  });

  it('writes every sheet empty, with its headings, then the instructions', async () => {
    await new ExcelService().raw(new ContactsTemplateExport());

    const [sheets, type] = jest.mocked(writeWorkbook).mock.calls[0];
    expect(type).toBe(ExcelTypeEnum.XLSX);
    expect(sheets.map(({ title }) => title)).toEqual([
      ...Object.values(CONTACT_IMPORT_SHEETS),
      CONTACT_IMPORT_INSTRUCTIONS_SHEET,
    ]);

    for (const key of sheetKeys) {
      const sheet = sheets.find(
        ({ title }) => title === CONTACT_IMPORT_SHEETS[key],
      );
      expect(sheet?.rows).toEqual([]);
      expect(sheet?.headings).toEqual(
        CONTACT_IMPORT_COLUMNS[key].map(({ heading }) => heading),
      );
    }

    const instructions = sheets.at(-1);
    const describedColumns = instructions?.rows.filter(
      (row) => row.length === 5,
    );
    // The table heading, then one row per column of every sheet.
    expect(describedColumns).toHaveLength(
      1 + Object.values(CONTACT_IMPORT_COLUMNS).flat().length,
    );
  });

  it('formats the phone and zip code columns as text', async () => {
    await new ExcelService().raw(new ContactsTemplateExport());

    const [sheets] = jest.mocked(writeWorkbook).mock.calls[0];
    const phones = sheets.find(
      ({ title }) => title === CONTACT_IMPORT_SHEETS.phones,
    );
    const addresses = sheets.find(
      ({ title }) => title === CONTACT_IMPORT_SHEETS.addresses,
    );

    expect(phones?.columns.map(({ format }) => format)).toEqual([
      undefined,
      '@',
      undefined,
    ]);
    expect(
      addresses?.columns[
        CONTACT_IMPORT_COLUMNS.addresses.findIndex(
          ({ heading }) => heading === 'zip_code',
        )
      ].format,
    ).toBe('@');
  });
});
