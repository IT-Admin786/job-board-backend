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
import { ExcelTypeEnum, type ExcelWorkbook } from '@/shared/types';
import { ContactsImporter } from './contacts.importer';

jest.mock('@/shared/modules/excel/read-workbook');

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

  // Every row of a child sheet is inserted.
  const insertAll = (rows: unknown[]) =>
    Promise.resolve({ inserted: rows.length, restored: 0 });

  const process = (workbook: ExcelWorkbook) => {
    jest
      .mocked(readWorkbook)
      .mockResolvedValue({ type: ExcelTypeEnum.XLSX, workbook });
    return service.process(Buffer.from('xlsx'));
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

    emailsService.importMany.mockImplementation(insertAll);
    mobileNumbersService.importMany.mockImplementation(insertAll);
    contactEmploymentHistoriesService.importMany.mockImplementation(insertAll);
    contactEducationsService.importMany.mockImplementation(insertAll);
    contactCertificationsService.importMany.mockImplementation(insertAll);
    contactLanguagesService.importMany.mockImplementation(insertAll);
    contactAddressesService.importMany.mockImplementation(insertAll);
    contactReferencesService.importMany.mockImplementation(insertAll);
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
      'has no email, phone or LinkedIn URL to identify it.',
      'contact_key "X9" is not in the Contacts sheet.',
    ]);
    expect(result.summary.contacts).toMatchObject({ created: 1, flagged: 4 });
  });

  it('fills the empty columns of an existing contact and restores it', async () => {
    contactsService.findAllByImportIdentifiers.mockResolvedValue([
      existingContact({
        email: 'ann@example.com',
        deletedAt: new Date(),
        lastName: 'Kept',
      }),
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
      { bio: 'New bio', deletedAt: null },
      manager,
    );
    expect(contactsService.createManyForImport).toHaveBeenCalledWith(
      [],
      manager,
    );
    expect(result.summary.contacts).toMatchObject({ updated: 1, restored: 1 });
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
      'matches an existing employer, but the file says candidate.',
      'matches an existing contact with the role "admin"; only candidates and employers can be imported.',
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
});
