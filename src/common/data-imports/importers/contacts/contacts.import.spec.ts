import { ExcelService } from '@/shared/modules';
import { readWorkbook } from '@/shared/modules/excel/read-workbook';
import {
  ExcelTypeEnum,
  type ExcelRow,
  type ExcelWorkbook,
} from '@/shared/types';
import { ContactsImport } from './contacts.import';

jest.mock('@/shared/modules/excel/read-workbook');

const CONTACTS_HEADING: ExcelRow = [
  'contact_key',
  'role',
  'first_name',
  'dob',
  'gender',
  'school_name',
];

describe('ContactsImport', () => {
  const excelService = new ExcelService();

  const importFile = async (workbook: ExcelWorkbook) => {
    jest
      .mocked(readWorkbook)
      .mockResolvedValue({ type: ExcelTypeEnum.XLSX, workbook });
    const contactsImport = new ContactsImport();
    await excelService.import(contactsImport, Buffer.from('xlsx'));
    return contactsImport;
  };

  const errorsOf = (contactsImport: ContactsImport) =>
    contactsImport
      .allSheets()
      .flatMap((sheet) =>
        sheet.failures.map(
          (failure) =>
            `${sheet.name} ${failure.row} ${failure.errors.join(' ')}`,
        ),
      );

  it('reads Excel cell values into the row DTOs', async () => {
    const contactsImport = await importFile({
      Contacts: [
        CONTACTS_HEADING,
        [
          'C1',
          'Candidate',
          'Ann',
          new Date('1990-01-31T00:00:00Z'),
          'prefer not to say',
        ],
        ['C2', 'employer', 'Bob', '1985-12-01', null, 'Lincoln High'],
      ],
      Phones: [
        ['contact_key', 'mobile'],
        ['C1', 4155550101],
        ['C2', '(415) 555-0102'],
      ],
      Educations: [
        [
          'contact_key',
          'education_level',
          'name_of_school',
          'is_currently_pursuing',
        ],
        ['C1', 'high school', 'Lincoln High', 'yes'],
      ],
      Languages: [
        ['contact_key', 'language_name'],
        ['C1', 'English'],
      ],
    });

    expect(errorsOf(contactsImport)).toEqual([]);
    expect(contactsImport.contacts.rows[0]).toMatchObject({
      role: 'candidate',
      dob: '1990-01-31',
      gender: 'PREFER_NOT_TO_SAY',
    });
    expect(contactsImport.phones.rows.map((row) => row.mobile)).toEqual([
      '4155550101',
      '4155550102',
    ]);
    expect(contactsImport.phones.rows[0].type).toBe('unknown');
    expect(contactsImport.educations.rows[0]).toMatchObject({
      educationLevel: 'High School',
      isCurrentlyPursuing: true,
    });
    expect(contactsImport.languages.rows[0]).toMatchObject({
      speakingAbility: 'None',
    });
  });

  it('reports invalid rows and leaves them out', async () => {
    const contactsImport = await importFile({
      Contacts: [
        CONTACTS_HEADING,
        ['C1', 'admin', 'Ann'],
        ['C2', 'candidate', null],
        ['C3', 'candidate', 'Cy', '03/04/1990'],
        ['C4', 'candidate', 'Di', '1990-02-30'],
        ['C5', 'employer', 'Ed'],
        ['C6', 'candidate', 'Flo'],
      ],
      Phones: [
        ['contact_key', 'mobile'],
        ['C6', '+14155550101'],
      ],
    });

    expect(errorsOf(contactsImport)).toEqual([
      'Contacts 2 role must be one of: candidate, employer',
      'Contacts 3 first_name is required',
      'Contacts 4 dob must be a date cell or YYYY-MM-DD',
      'Contacts 5 dob must be a real date, e.g. 1990-01-31',
      'Contacts 6 school_name is required',
      'Phones 2 mobile must be 6 to 20 digits without a country code, e.g. 4155550101',
    ]);
    expect(contactsImport.contacts.rows.map((row) => row.contactKey)).toEqual([
      'C6',
    ]);
  });

  it('only requires the Contacts sheet', async () => {
    await expect(importFile({ Emails: [['contact_key']] })).rejects.toThrow(
      'The file has no Contacts sheet.',
    );
    await expect(
      importFile({ Contacts: [CONTACTS_HEADING], Notes: [['anything']] }),
    ).resolves.toBeInstanceOf(ContactsImport);
  });
});
