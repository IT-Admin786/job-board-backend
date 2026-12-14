import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { EntityManager } from 'typeorm';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactReferencesService } from '@/auth/contact-references/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailEntity } from '@/auth/emails/entity';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import { DataImportsService } from '@/common/data-imports/service';
import { LanguagesService } from '@/common/languages/service';
import { ExcelService } from '@/shared/modules';
import { readWorkbook } from '@/shared/modules/excel/read-workbook';
import { writeWorkbook } from '@/shared/modules/excel/write-workbook';
import {
  ExcelTypeEnum,
  type ExcelWorkbook,
  type ExcelWriteSheet,
} from '@/shared/types';
import { ContactsImporter } from './contacts.importer';

jest.mock('@/shared/modules/excel/read-workbook');
jest.mock('@/shared/modules/excel/write-workbook');

const APP_URL = 'https://admin.example.com';

// The sheet of a written result file: the first call of writeWorkbook
// writes the imported file, the second the error file.
function writtenSheet(call: number, title: string) {
  const [sheets] = jest.mocked(writeWorkbook).mock.calls[call];
  return sheets.find((sheet) => sheet.title === title) as ExcelWriteSheet;
}

// The cell of a written sheet's row under `heading`.
function cell(sheet: ExcelWriteSheet, row: number, heading: string) {
  return sheet.rows[row][sheet.headings.indexOf(heading)];
}
const EXISTING_ID = '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';

const CONTACTS_HEADING = ['contact_key', 'role', 'first_name', 'last_name'];
const EMAILS_HEADING = ['contact_key', 'email'];

function existingContact(
  fields: Omit<Partial<ContactEntity>, 'role'> & {
    email: string;
    role?: string;
  },
) {
  const { email, role = 'Candidate', ...contact } = fields;
  return {
    contactId: 'existing-1',
    lastName: null,
    dob: null,
    gender: null,
    linkedinUrl: null,
    websiteUrl: null,
    bio: null,
    unverifiedSchoolName: null,
    deletedAt: null,
    role: { name: role } as RoleEntity,
    emails: [{ email } as EmailEntity],
    mobiles: [],
    ...contact,
  } as ContactEntity;
}

describe('ContactsImporter', () => {
  let service: ContactsImporter;
  let dataImportsService: DeepMocked<DataImportsService>;
  let rolesService: DeepMocked<RolesService>;
  let languagesService: DeepMocked<LanguagesService>;
  let contactsService: DeepMocked<ContactsService>;
  let emailsService: DeepMocked<EmailsService>;
  let mobileNumbersService: DeepMocked<MobileNumbersService>;
  let contactEmploymentHistoriesService: DeepMocked<ContactEmploymentHistoriesService>;
  let contactEducationsService: DeepMocked<ContactEducationsService>;
  let contactCertificationsService: DeepMocked<ContactCertificationsService>;
  let contactLanguagesService: DeepMocked<ContactLanguagesService>;
  let contactAddressesService: DeepMocked<ContactAddressesService>;
  let contactReferencesService: DeepMocked<ContactReferencesService>;
  const manager = createMock<EntityManager>();

  // Every row of a child sheet is created.
  const createAll = (rows: unknown[]) =>
    Promise.resolve({ created: rows.length, skipped: [] });

  const process = (workbook: ExcelWorkbook) => {
    jest
      .mocked(readWorkbook)
      .mockResolvedValue({ type: ExcelTypeEnum.XLSX, workbook });
    return service.process(Buffer.from('xlsx'), { appUrl: APP_URL });
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactsImporter,
        ExcelService,
        {
          provide: DataImportsService,
          useValue: createMock<DataImportsService>(),
        },
        {
          provide: RolesService,
          useValue: createMock<RolesService>(),
        },
        {
          provide: LanguagesService,
          useValue: createMock<LanguagesService>(),
        },
        {
          provide: ContactsService,
          useValue: createMock<ContactsService>(),
        },
        {
          provide: EmailsService,
          useValue: createMock<EmailsService>(),
        },
        {
          provide: MobileNumbersService,
          useValue: createMock<MobileNumbersService>(),
        },
        {
          provide: ContactEmploymentHistoriesService,
          useValue: createMock<ContactEmploymentHistoriesService>(),
        },
        {
          provide: ContactEducationsService,
          useValue: createMock<ContactEducationsService>(),
        },
        {
          provide: ContactCertificationsService,
          useValue: createMock<ContactCertificationsService>(),
        },
        {
          provide: ContactLanguagesService,
          useValue: createMock<ContactLanguagesService>(),
        },
        {
          provide: ContactAddressesService,
          useValue: createMock<ContactAddressesService>(),
        },
        {
          provide: ContactReferencesService,
          useValue: createMock<ContactReferencesService>(),
        },
      ],
    }).compile();

    service = module.get(ContactsImporter);
    dataImportsService = module.get(DataImportsService);
    rolesService = module.get(RolesService);
    languagesService = module.get(LanguagesService);
    contactsService = module.get(ContactsService);
    emailsService = module.get(EmailsService);
    mobileNumbersService = module.get(MobileNumbersService);
    contactEmploymentHistoriesService = module.get(
      ContactEmploymentHistoriesService,
    );
    contactEducationsService = module.get(ContactEducationsService);
    contactCertificationsService = module.get(ContactCertificationsService);
    contactLanguagesService = module.get(ContactLanguagesService);
    contactAddressesService = module.get(ContactAddressesService);
    contactReferencesService = module.get(ContactReferencesService);

    dataImportsService.transaction.mockImplementation((_type, work) =>
      work(manager),
    ) as never;
    rolesService.findManyByNamesCaseInsensitive.mockResolvedValue([
      { name: 'Candidate', roleId: 'candidate-role' } as RoleEntity,
      { name: 'employer', roleId: 'employer-role' } as RoleEntity,
    ]);
    languagesService.findOrCreateManyByNames.mockResolvedValue([]);
    contactsService.findAllByImportIdentifiers.mockResolvedValue([]);
    contactsService.findAllByIdsForImport.mockResolvedValue([]);
    jest.mocked(writeWorkbook).mockClear();
    jest.mocked(writeWorkbook).mockResolvedValue(Buffer.from('result file'));

    emailsService.importMany.mockImplementation(createAll);
    mobileNumbersService.importMany.mockImplementation(createAll);
    contactEmploymentHistoriesService.importMany.mockImplementation(createAll);
    contactEducationsService.importMany.mockImplementation(createAll);
    contactCertificationsService.importMany.mockImplementation(createAll);
    contactLanguagesService.importMany.mockImplementation(createAll);
    contactAddressesService.importMany.mockImplementation(createAll);
    contactReferencesService.importMany.mockImplementation(createAll);
  });

  it('creates new contacts with the existing role and links their rows', async () => {
    const result = await process({
      Contacts: [CONTACTS_HEADING, ['C1', 'candidate', 'Ann']],
      Emails: [EMAILS_HEADING, ['C1', 'ann@example.com']],
    });

    const [[contacts]] = contactsService.createManyForImport.mock.calls;
    expect(contacts).toEqual([
      expect.objectContaining({ firstName: 'Ann', roleId: 'candidate-role' }),
    ]);
    expect(emailsService.importMany).toHaveBeenCalledWith(
      [
        {
          contactId: contacts[0].contactId,
          email: 'ann@example.com',
          emailType: 'unknown',
        },
      ],
      manager,
    );
    expect(result).toMatchObject({
      totalRows: 1,
      issues: [],
      summary: { contacts: { created: 1 } },
    });
  });

  it('fails before writing anything when a role is missing', async () => {
    rolesService.findManyByNamesCaseInsensitive.mockResolvedValue([
      { name: 'Candidate', roleId: 'candidate-role' } as RoleEntity,
    ]);

    await expect(
      process({
        Contacts: [
          [...CONTACTS_HEADING, 'school_name'],
          ['C1', 'employer', 'Ann', null, 'Lincoln High'],
        ],
      }),
    ).rejects.toThrow(
      'The role "employer" doesn\'t exist. Create it first, then upload the file again.',
    );
    expect(contactsService.createManyForImport).not.toHaveBeenCalled();
  });

  it('flags contacts that are ambiguous within the file', async () => {
    const result = await process({
      Contacts: [
        CONTACTS_HEADING,
        ['C1', 'candidate', 'Ann'],
        ['C1', 'candidate', 'Ann again'],
        ['C2', 'candidate', 'Bob'],
        ['C3', 'candidate', 'Cy'],
        ['C4', 'candidate', 'Di'],
      ],
      Emails: [
        EMAILS_HEADING,
        ['C1', 'ann@example.com'],
        ['C2', 'shared@example.com'],
        ['C3', 'shared@example.com'],
        ['X9', 'nobody@example.com'],
      ],
    });

    expect(result.issues.map((issue) => issue.message)).toEqual([
      'contact_key "C1" is used by more than one row.',
      'shared@example.com is also used by C3 in this file.',
      'shared@example.com is also used by C2 in this file.',
      'This contact has no email, phone or LinkedIn URL to identify it.',
      'contact_key "X9" is not in the Contacts sheet, nor the id of an existing contact.',
    ]);
    expect(result.summary.contacts).toEqual({
      inFile: 5,
      created: 1,
      updated: 0,
      unchanged: 0,
      skipped: 4,
    });
  });

  it('fills the empty columns of an existing contact', async () => {
    contactsService.findAllByImportIdentifiers.mockResolvedValue([
      existingContact({ email: 'ann@example.com', lastName: 'Kept' }),
    ]);

    const result = await process({
      Contacts: [
        [...CONTACTS_HEADING, 'bio'],
        ['C1', 'candidate', 'Ann', 'Ignored', 'New bio'],
      ],
      Emails: [EMAILS_HEADING, ['C1', 'ANN@example.com']],
    });

    expect(contactsService.updateForImport).toHaveBeenCalledWith(
      'existing-1',
      { bio: 'New bio' },
      manager,
    );
    expect(contactsService.createManyForImport).toHaveBeenCalledWith(
      [],
      manager,
    );
    expect(result.summary.contacts).toMatchObject({ created: 0, updated: 1 });
  });

  it('flags a contact that matches a deleted contact', async () => {
    contactsService.findAllByImportIdentifiers.mockResolvedValue([
      existingContact({ email: 'ann@example.com', deletedAt: new Date() }),
    ]);

    const result = await process({
      Contacts: [CONTACTS_HEADING, ['C1', 'candidate', 'Ann']],
      Emails: [EMAILS_HEADING, ['C1', 'ann@example.com']],
    });

    expect(result.issues).toEqual([
      {
        sheet: 'Contacts',
        row: 2,
        key: 'C1',
        message: 'Matches a deleted contact, so it was not imported.',
      },
    ]);
    expect(contactsService.updateForImport).not.toHaveBeenCalled();
    expect(emailsService.importMany).toHaveBeenCalledWith([], manager);
    expect(result.summary.contacts).toMatchObject({ created: 0, skipped: 1 });
  });

  it('reports each row a table skipped on its Excel row', async () => {
    emailsService.importMany.mockResolvedValue({
      created: 1,
      skipped: [
        { index: 1, message: 'bob@example.com is already used by a contact.' },
      ],
    });

    const result = await process({
      Contacts: [CONTACTS_HEADING, ['C1', 'candidate', 'Ann']],
      Emails: [
        EMAILS_HEADING,
        ['C1', 'ann@example.com'],
        ['C1', 'bob@example.com'],
      ],
    });

    expect(result.issues).toEqual([
      {
        sheet: 'Emails',
        row: 3,
        key: 'C1',
        message: 'bob@example.com is already used by a contact.',
      },
    ]);
    expect(result.summary.emails).toEqual({
      inFile: 2,
      created: 1,
      skipped: 1,
    });
  });

  it('flags an existing contact with a different role', async () => {
    contactsService.findAllByImportIdentifiers.mockResolvedValue([
      existingContact({ email: 'ann@example.com', role: 'employer' }),
      existingContact({
        contactId: 'existing-2',
        email: 'bob@example.com',
        role: 'admin',
      }),
    ]);

    const result = await process({
      Contacts: [
        CONTACTS_HEADING,
        ['C1', 'candidate', 'Ann'],
        ['C2', 'candidate', 'Bob'],
      ],
      Emails: [
        EMAILS_HEADING,
        ['C1', 'ann@example.com'],
        ['C2', 'bob@example.com'],
      ],
    });

    expect(result.issues.map((issue) => issue.message)).toEqual([
      'Matches an existing employer, but the file says candidate.',
      'Matches an existing contact with the role "admin"; only candidates and employers can be imported.',
    ]);
    expect(contactsService.updateForImport).not.toHaveBeenCalled();
  });

  it('imports only one currently pursuing education per contact', async () => {
    const result = await process({
      Contacts: [CONTACTS_HEADING, ['C1', 'candidate', 'Ann']],
      Emails: [EMAILS_HEADING, ['C1', 'ann@example.com']],
      Educations: [
        [
          'contact_key',
          'education_level',
          'name_of_school',
          'is_currently_pursuing',
        ],
        ['C1', 'GED', 'One', 'yes'],
        ['C1', 'GED', 'Two', 'yes'],
      ],
    });

    const [[educations]] = contactEducationsService.importMany.mock.calls;
    expect(educations.map((row) => row.isCurrentlyPersuing)).toEqual([
      true,
      false,
    ]);
    expect(result.issues).toEqual([
      expect.objectContaining({ sheet: 'Educations', row: 3 }),
    ]);
  });

  it('writes the imported rows and the rows with errors to two files', async () => {
    emailsService.importMany.mockResolvedValue({
      created: 1,
      skipped: [
        {
          index: 1,
          message: 'taken@example.com is already used by a contact.',
        },
      ],
    });

    const result = await process({
      Contacts: [
        CONTACTS_HEADING,
        ['C1', 'candidate', 'Ann'],
        ['C2', 'candidate', 'Bob'],
        ['C3', 'candidate', null, 'Cy'],
      ],
      Emails: [
        EMAILS_HEADING,
        ['C1', 'ann@example.com'],
        ['C1', 'taken@example.com'],
        ['C3', 'cy@example.com'],
      ],
    });

    const [[[{ contactId }]]] = contactsService.createManyForImport.mock.calls;
    // Invalid rows and rows of a skipped contact count as skipped, like
    // the rows the tables skipped: skipped is the sheet's error file rows.
    expect(result.summary.contacts).toEqual({
      inFile: 3,
      created: 1,
      updated: 0,
      unchanged: 0,
      skipped: 2,
    });
    expect(result.summary.emails).toEqual({
      inFile: 3,
      created: 1,
      skipped: 2,
    });
    expect(result.importedFile).toEqual({
      file: Buffer.from('result file'),
      rows: 2,
    });
    expect(result.errorFile).toEqual({
      file: Buffer.from('result file'),
      rows: 4,
    });

    const importedContacts = writtenSheet(0, 'Contacts');
    expect(importedContacts.rows).toHaveLength(1);
    expect(cell(importedContacts, 0, 'contact_key')).toEqual({
      text: contactId,
      hyperlink: `${APP_URL}/contacts/${contactId}`,
    });
    expect(cell(importedContacts, 0, 'first_name')).toBe('Ann');
    const importedEmails = writtenSheet(0, 'Emails');
    expect(importedEmails.rows).toHaveLength(1);
    expect(cell(importedEmails, 0, 'email')).toBe('ann@example.com');

    const errorContacts = writtenSheet(1, 'Contacts');
    expect(errorContacts.headings.at(-1)).toBe('error_message');
    expect(cell(errorContacts, 0, 'contact_key')).toBe('C2');
    expect(cell(errorContacts, 0, 'error_message')).toBe(
      'This contact has no email, phone or LinkedIn URL to identify it.',
    );
    expect(cell(errorContacts, 1, 'contact_key')).toBe('C3');
    expect(cell(errorContacts, 1, 'last_name')).toBe('Cy');
    expect(cell(errorContacts, 1, 'error_message')).toEqual(
      expect.stringContaining('first_name'),
    );

    const errorEmails = writtenSheet(1, 'Emails');
    expect(cell(errorEmails, 0, 'contact_key')).toEqual({
      text: contactId,
      hyperlink: `${APP_URL}/contacts/${contactId}`,
    });
    expect(cell(errorEmails, 0, 'email')).toBe('taken@example.com');
    expect(cell(errorEmails, 0, 'error_message')).toBe(
      'taken@example.com is already used by a contact.',
    );
    expect(cell(errorEmails, 1, 'contact_key')).toBe('C3');
    expect(cell(errorEmails, 1, 'error_message')).toBe(
      'Not imported because the contact "C3" was not imported; see its row in the Contacts sheet.',
    );
  });

  it('adds rows to an existing contact named by its id', async () => {
    contactsService.findAllByIdsForImport.mockResolvedValue([
      existingContact({ contactId: EXISTING_ID, email: 'ann@example.com' }),
    ]);

    const result = await process({
      Contacts: [CONTACTS_HEADING],
      Emails: [EMAILS_HEADING, [EXISTING_ID, 'new@example.com']],
    });

    expect(contactsService.findAllByIdsForImport).toHaveBeenCalledWith(
      [EXISTING_ID],
      manager,
    );
    expect(emailsService.importMany).toHaveBeenCalledWith(
      [
        {
          contactId: EXISTING_ID,
          email: 'new@example.com',
          emailType: 'unknown',
        },
      ],
      manager,
    );
    expect(result.issues).toEqual([]);
  });

  it('reports rows naming a deleted contact by its id', async () => {
    contactsService.findAllByIdsForImport.mockResolvedValue([
      existingContact({
        contactId: EXISTING_ID,
        email: 'ann@example.com',
        deletedAt: new Date(),
      }),
    ]);

    const result = await process({
      Contacts: [CONTACTS_HEADING],
      Emails: [EMAILS_HEADING, [EXISTING_ID, 'new@example.com']],
    });

    expect(emailsService.importMany).toHaveBeenCalledWith([], manager);
    expect(result.issues).toEqual([
      {
        sheet: 'Emails',
        row: 2,
        key: EXISTING_ID,
        message: `contact_key "${EXISTING_ID}" is a deleted contact.`,
      },
    ]);
  });

  // Two imports with overlapping contacts must lock them in one order: all
  // of them, sorted by the database, before any contact or child row is
  // written.
  it('locks every existing contact it may write to before writing any', async () => {
    contactsService.findAllByIdsForImport.mockResolvedValue([
      existingContact({ contactId: EXISTING_ID, email: 'bo@example.com' }),
    ]);
    contactsService.findAllByImportIdentifiers.mockResolvedValue([
      existingContact({ email: 'ann@example.com' }),
    ]);

    await process({
      Contacts: [
        [...CONTACTS_HEADING, 'bio'],
        ['C1', 'candidate', 'Ann', 'Ignored', 'New bio'],
      ],
      Emails: [
        EMAILS_HEADING,
        ['C1', 'ann@example.com'],
        [EXISTING_ID, 'bo2@example.com'],
      ],
      Phones: [
        ['contact_key', 'mobile'],
        [EXISTING_ID, '4155550101'],
      ],
    });

    const lock = contactsService.lockContactsForImport.mock;
    expect(lock.calls).toHaveLength(1);
    expect(new Set(lock.calls[0][0])).toEqual(
      new Set([EXISTING_ID, 'existing-1']),
    );
    const lockedAt = lock.invocationCallOrder[0];
    for (const { invocationCallOrder } of [
      contactsService.updateForImport.mock,
      contactsService.createManyForImport.mock,
      emailsService.importMany.mock,
      mobileNumbersService.importMany.mock,
    ]) {
      expect(lockedAt).toBeLessThan(invocationCallOrder[0]);
    }
  });
});
