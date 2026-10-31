import { UnprocessableEntityException } from '@nestjs/common';

import { ExcelEmailField, ExcelStringField } from '@/shared/decorators';
import { ExcelRowDto } from '@/shared/dto';
import {
  ExcelTypeEnum,
  type ExcelExportCell,
  type ExcelRowFailure,
  type ExcelWorkbook,
  type ExcelWriteSheet,
  type FromArray,
  type SkipsOnFailure,
  type ToCollection,
  type WithColumnFormatting,
  type WithColumnWidths,
  type WithHeadingRow,
  type WithHeadings,
  type WithMapping,
  type WithMaxRows,
  type WithTitle,
  type WithValidation,
} from '@/shared/types';
import { ExcelService } from './excel.service';
import { readWorkbook } from './read-workbook';
import { writeWorkbook } from './write-workbook';

jest.mock('./read-workbook');
jest.mock('./write-workbook');

class PersonRowDto extends ExcelRowDto {
  @ExcelStringField({ maxLength: 20 })
  firstName: string;

  @ExcelEmailField({ optional: true })
  email?: string;
}

// A sheet import using every concern ExcelService knows about for a sheet.
class PeopleImport
  implements
    WithHeadingRow,
    WithValidation<PersonRowDto>,
    SkipsOnFailure,
    WithMaxRows,
    ToCollection<PersonRowDto>
{
  rows: PersonRowDto[] = [];
  failures: ExcelRowFailure[] = [];

  headingRow() {
    return 1;
  }

  rowDto() {
    return PersonRowDto;
  }

  onFailure(...failures: ExcelRowFailure[]) {
    this.failures.push(...failures);
  }

  maxRows() {
    return 3;
  }

  collection(rows: PersonRowDto[]) {
    this.rows = rows;
  }
}

describe('ExcelService', () => {
  const service = new ExcelService();
  const file = Buffer.from('xlsx');

  const fileHas = (
    workbook: ExcelWorkbook,
    type: ExcelTypeEnum = ExcelTypeEnum.XLSX,
  ) => jest.mocked(readWorkbook).mockResolvedValue({ type, workbook });

  it('reads rows below the heading row as objects keyed by camelCase heading', async () => {
    fileHas({
      People: [
        ['First Name', 'Email'],
        ['  Ann ', 'ANN@EXAMPLE.COM'],
        [null, ''],
        ['Bob', null],
      ],
    });
    const people = new PeopleImport();

    await service.import(people, file);

    expect(people.rows).toEqual([
      expect.objectContaining({
        rowNumber: 2,
        firstName: 'Ann',
        email: 'ann@example.com',
      }),
      expect.objectContaining({ rowNumber: 4, firstName: 'Bob' }),
    ]);
    expect(people.rows[0]).toBeInstanceOf(PersonRowDto);
  });

  it('passes invalid rows to onFailure, naming the column as in the file', async () => {
    fileHas({
      People: [
        ['first_name', 'email'],
        ['Ann', 'not-an-email'],
        [null, 'bob@example.com'],
      ],
    });
    const people = new PeopleImport();

    await service.import(people, file);

    expect(people.rows).toHaveLength(0);
    expect(people.failures).toEqual([
      {
        row: 2,
        attribute: 'email',
        errors: ['email is not a valid email'],
        values: { firstName: 'Ann', email: 'not-an-email' },
      },
      {
        row: 3,
        attribute: 'first_name',
        errors: ['first_name is required'],
        values: { email: 'bob@example.com' },
      },
    ]);
  });

  it('fails the import on an invalid row without SkipsOnFailure', async () => {
    fileHas({
      People: [
        ['first_name', 'email'],
        ['Ann', 'bad'],
      ],
    });
    const strict = {
      headingRow: () => 1,
      rowDto: () => PersonRowDto,
    };

    await expect(
      service.import({ sheets: () => ({ People: strict }) }, file),
    ).rejects.toThrow(
      new UnprocessableEntityException(
        'People row 2: email is not a valid email',
      ),
    );
  });

  it('fails the import when a sheet has more rows than maxRows()', async () => {
    fileHas({
      People: [['first_name'], ['A'], ['B'], ['C'], ['D']],
    });

    await expect(service.import(new PeopleImport(), file)).rejects.toThrow(
      'The People sheet has 4 rows; the limit is 3.',
    );
  });

  it('fails the import when a heading is repeated', async () => {
    fileHas({
      People: [
        ['first_name', 'First Name'],
        ['A', 'B'],
      ],
    });

    await expect(service.import(new PeopleImport(), file)).rejects.toThrow(
      'The People sheet has the column "first_name" more than once.',
    );
  });

  describe('WithMultipleSheets', () => {
    it('imports each sheet with its own import, matching names ignoring case', async () => {
      fileHas({
        people: [['first_name'], ['Ann']],
        Other: [['first_name'], ['Bob']],
      });
      const people = new PeopleImport();

      await service.import({ sheets: () => ({ People: people }) }, file);

      expect(people.rows.map((row) => row.firstName)).toEqual(['Ann']);
    });

    it('fails the import when a sheet is missing', async () => {
      fileHas({ Other: [] });

      await expect(
        service.import(
          { sheets: () => ({ People: new PeopleImport() }) },
          file,
        ),
      ).rejects.toThrow('The file has no "People" sheet.');
    });

    it("reads a CSV file as the import's first sheet", async () => {
      fileHas({ Sheet1: [['first_name'], ['Ann']] }, ExcelTypeEnum.CSV);
      const people = new PeopleImport();
      const onUnknownSheet = jest.fn();

      await service.import(
        {
          sheets: () => ({ People: people, Other: new PeopleImport() }),
          onUnknownSheet,
        },
        file,
      );

      expect(people.rows.map((row) => row.firstName)).toEqual(['Ann']);
      expect(onUnknownSheet).toHaveBeenCalledWith('Other');
    });

    it('calls onUnknownSheet for a missing sheet with SkipsUnknownSheets', async () => {
      fileHas({ Other: [] });
      const onUnknownSheet = jest.fn();

      await service.import(
        { sheets: () => ({ People: new PeopleImport() }), onUnknownSheet },
        file,
      );

      expect(onUnknownSheet).toHaveBeenCalledWith('People');
    });
  });

  it('gives the raw rows of the first sheet to an import without other concerns', async () => {
    fileHas({ First: [['a', 1]], Second: [['b', 2]] });
    const collection = jest.fn();

    await service.import({ collection }, file);

    expect(collection).toHaveBeenCalledWith([['a', 1]]);
  });
});

type Person = { name: string; joined: Date; active: boolean; phone: string };

// An export using every concern ExcelService knows about for a sheet.
class PeopleExport
  implements
    FromArray<Person>,
    WithHeadings,
    WithMapping<Person>,
    WithTitle,
    WithColumnWidths,
    WithColumnFormatting
{
  constructor(private readonly people: Person[]) {}

  array() {
    return this.people;
  }

  headings() {
    return ['Name', 'Joined', 'Active', 'Phone'];
  }

  map(person: Person): ExcelExportCell[] {
    return [person.name, person.joined, person.active, person.phone];
  }

  title() {
    return 'People: active';
  }

  columnWidths() {
    return { A: 30 };
  }

  columnFormats() {
    return { D: '@' };
  }
}

describe('ExcelService exports', () => {
  const service = new ExcelService();
  const joined = new Date('2026-01-31T00:00:00Z');
  const ann: Person = {
    name: 'Ann',
    joined,
    active: true,
    phone: '0412345678',
  };

  // The sheets passed to the write worker.
  const writtenSheets = () =>
    jest.mocked(writeWorkbook).mock.calls.at(-1)?.[0] as ExcelWriteSheet[];

  beforeEach(() => {
    jest.mocked(writeWorkbook).mockReset();
    jest.mocked(writeWorkbook).mockResolvedValue(Buffer.from('xlsx'));
  });

  it('maps each item to a row and sizes and formats the columns', async () => {
    await service.raw(new PeopleExport([ann]));

    expect(writtenSheets()).toEqual([
      {
        title: 'People  active',
        headings: ['Name', 'Joined', 'Active', 'Phone'],
        rows: [['Ann', joined, 'Yes', '0412345678']],
        columns: [
          { width: 30, format: undefined },
          { width: 12, format: undefined },
          { width: 8, format: undefined },
          { width: 12, format: '@' },
        ],
      },
    ]);
  });

  it('writes each sheet of WithMultipleSheets under its name', async () => {
    await service.raw({
      sheets: () => ({
        Current: new PeopleExport([ann]),
        Empty: { headings: () => ['Name'] },
      }),
    });

    expect(
      writtenSheets().map(({ title, rows }) => [title, rows.length]),
    ).toEqual([
      ['Current', 1],
      ['Empty', 0],
    ]);
  });

  it('loads FromQuery items in chunks', async () => {
    const people = Array.from({ length: 1500 }, (_, i) => [`Person ${i}`]);
    const query = {
      getCount: jest.fn().mockResolvedValue(people.length),
      clone: () => {
        let skip = 0;
        const page = {
          skip: (offset: number) => ((skip = offset), page),
          take: (limit: number) => ({
            getMany: () => Promise.resolve(people.slice(skip, skip + limit)),
          }),
        };
        return page;
      },
    };

    await service.raw({ query: () => query });

    expect(writtenSheets()[0].rows).toEqual(people);
  });

  it('refuses more rows than the export limit', async () => {
    const tooMany = Array.from({ length: 25_001 }, () => ['x']);

    await expect(service.raw({ array: () => tooMany })).rejects.toThrow(
      new UnprocessableEntityException(
        'The export has more than 25000 rows. Narrow the filters and try again.',
      ),
    );
    expect(writeWorkbook).not.toHaveBeenCalled();
  });

  it('returns a download with the xlsx type and file name', async () => {
    const download = await service.download(
      new PeopleExport([ann]),
      'people – 2026',
    );

    expect(download.getHeaders()).toEqual({
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="people _ 2026.xlsx"; filename*=UTF-8''people%20%E2%80%93%202026.xlsx`,
      length: 4,
    });
  });

  it('writes a CSV download when the file name ends in .csv', async () => {
    const download = await service.download(
      new PeopleExport([ann]),
      'people.csv',
    );

    expect(writeWorkbook).toHaveBeenCalledWith(
      expect.any(Array),
      ExcelTypeEnum.CSV,
    );
    expect(download.getHeaders()).toMatchObject({
      type: 'text/csv; charset=utf-8',
      disposition: `attachment; filename="people.csv"; filename*=UTF-8''people.csv`,
    });
  });

  it('refuses to write several sheets to one CSV file', async () => {
    await expect(
      service.raw(
        {
          sheets: () => ({ A: { array: () => [] }, B: { array: () => [] } }),
        },
        ExcelTypeEnum.CSV,
      ),
    ).rejects.toThrow(
      'A CSV file has one sheet, but this export has 2. Export it as .xlsx.',
    );
  });
});
