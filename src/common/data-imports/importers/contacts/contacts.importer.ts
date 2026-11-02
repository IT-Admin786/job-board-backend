import { randomUUID } from 'node:crypto';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactReferencesService } from '@/auth/contact-references/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ContactImportCreate, ContactImportFields } from '@/auth/contacts/type';
import { EmailsService } from '@/auth/emails/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RolesService } from '@/auth/roles/service';
import { DataImportsService } from '@/common/data-imports/service';
import {
  DataImporter,
  DataImportIssue,
  DataImportResult,
  DataImportSummary,
} from '@/common/data-imports/types';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguagesService } from '@/common/languages/service';
import { ExcelService } from '@/shared/modules';
import {
  ContactImportRoleEnum,
  DataTransferTypeEnum,
  ExcelRowFailure,
  ImportWriteResult,
} from '@/shared/types';
import { ContactSheetImport } from './contact-sheet.import';
import { ContactsImport } from './contacts.import';
import { ImportContactChildRowDto, ImportContactRowDto } from './dto';

// The existing contact a Contacts row is for, or why the row is flagged.
type ContactMatch = { contact?: ContactEntity; problem?: string };

// A child row with the id of its contact instead of its contact_key.
type LinkedRow<Row> = Omit<Row, 'contactKey' | 'rowNumber'> & {
  contactId: string;
};

@Injectable()
export class ContactsImporter implements DataImporter {
  constructor(
    private readonly excelService: ExcelService,
    private readonly dataImportsService: DataImportsService,
    private readonly rolesService: RolesService,
    private readonly languagesService: LanguagesService,
    private readonly contactsService: ContactsService,
    private readonly emailsService: EmailsService,
    private readonly mobileNumbersService: MobileNumbersService,
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
    private readonly contactEducationsService: ContactEducationsService,
    private readonly contactCertificationsService: ContactCertificationsService,
    private readonly contactLanguagesService: ContactLanguagesService,
    private readonly contactAddressesService: ContactAddressesService,
    private readonly contactReferencesService: ContactReferencesService,
  ) {}

  // Reads the workbook and writes it into the contact tables in one
  // transaction. Throws an HttpException with a user-safe message when the
  // whole file is rejected; problems with single rows are returned as
  // issues instead.
  async process(file: Buffer): Promise<DataImportResult> {
    const workbook = new ContactsImport();
    await this.excelService.import(workbook, file);

    const roleIds = await this.findRoleIds(workbook.contacts.rows);
    // Before the transaction: languages are a shared list, and
    // LanguagesService already handles two requests creating the same one.
    const languages = await this.languagesService.findOrCreateManyByNames(
      workbook.languages.rows.map((row) => row.languageName),
    );

    const issues = workbook
      .allSheets()
      .flatMap((sheet) =>
        sheet.failures.map((failure) => this.toIssue(sheet.name, failure)),
      );

    return this.dataImportsService.transaction(
      DataTransferTypeEnum.CONTACTS,
      async (manager) => {
        const { contactIds, ...contacts } = await this.saveContacts(
          workbook,
          roleIds,
          issues,
          manager,
        );
        const summary = await this.saveChildRows(
          workbook,
          contactIds,
          languages,
          issues,
          manager,
        );

        return {
          totalRows:
            workbook.contacts.rows.length +
            new Set(workbook.contacts.failures.map((failure) => failure.row))
              .size,
          issues,
          summary: { contacts, ...summary },
        };
      },
    );
  }

  // ====== Helper functions ======

  // Role ids by name. Roles are never created here: a missing one fails the
  // import before anything is written.
  async findRoleIds(contacts: ImportContactRowDto[]) {
    const roles = await this.rolesService.findManyByNamesCaseInsensitive(
      Object.values(ContactImportRoleEnum),
    );
    const roleIds = new Map(
      roles.map((role) => [role.name.toLowerCase(), role.roleId]),
    );

    for (const { role } of contacts) {
      if (!roleIds.has(role)) {
        throw new UnprocessableEntityException(
          `The role "${role}" doesn't exist. Create it first, then upload the file again.`,
        );
      }
    }

    return roleIds;
  }

  // Creates the new contacts, and fills in or restores the existing ones.
  // Returns the contact id of every contact_key that was saved.
  async saveContacts(
    workbook: ContactsImport,
    roleIds: Map<string, string>,
    issues: DataImportIssue[],
    manager: EntityManager,
  ) {
    const result = {
      contactIds: new Map<string, string>(),
      created: 0,
      updated: 0,
      restored: 0,
      flagged: 0,
    };
    const flag = (row: ImportContactRowDto, message: string) => {
      result.flagged++;
      issues.push({
        sheet: workbook.contacts.name,
        row: row.rowNumber,
        key: row.contactKey,
        message,
      });
    };

    const rows = this.withUniqueContactKeys(workbook.contacts.rows, flag);
    const identifiers = this.identifiersByContactKey(workbook);
    const owners = this.ownersByIdentifier(rows, identifiers);
    const existingContacts = await this.findExistingContacts(
      identifiers,
      manager,
    );
    const newContacts: ContactImportCreate[] = [];

    for (const row of rows) {
      const { contact, problem } = this.matchContact(
        row,
        identifiers,
        owners,
        existingContacts,
      );

      if (problem) {
        flag(row, problem);
      } else if (contact) {
        result.contactIds.set(row.contactKey, contact.contactId);
        if (await this.updateContact(contact, row, manager)) result.updated++;
        if (contact.deletedAt) result.restored++;
      } else {
        const contactId = randomUUID();
        result.contactIds.set(row.contactKey, contactId);
        result.created++;
        newContacts.push({
          ...this.contactFields(row),
          contactId,
          firstName: row.firstName,
          roleId: roleIds.get(row.role)!,
        });
      }
    }

    await this.contactsService.createManyForImport(newContacts, manager);

    return result;
  }

  // Keeps the first row of each contact_key and flags the others.
  withUniqueContactKeys(
    rows: ImportContactRowDto[],
    flag: (row: ImportContactRowDto, message: string) => void,
  ) {
    const seen = new Set<string>();

    return rows.filter((row) => {
      if (seen.has(row.contactKey)) {
        flag(
          row,
          `contact_key "${row.contactKey}" is used by more than one row.`,
        );
        return false;
      }

      seen.add(row.contactKey);
      return true;
    });
  }

  // Every email, mobile and LinkedIn URL each contact_key can be found by,
  // e.g. "email:jane@example.com".
  identifiersByContactKey(workbook: ContactsImport) {
    const identifiers = new Map<string, Set<string>>();
    const add = (contactKey: string, identifier: string) => {
      identifiers.set(
        contactKey,
        (identifiers.get(contactKey) ?? new Set()).add(identifier),
      );
    };

    for (const { contactKey, email } of workbook.emails.rows) {
      add(contactKey, `email:${email}`);
    }
    for (const { contactKey, mobile } of workbook.phones.rows) {
      add(contactKey, `mobile:${mobile}`);
    }
    for (const { contactKey, linkedinUrl } of workbook.contacts.rows) {
      if (linkedinUrl) add(contactKey, `linkedin:${linkedinUrl.toLowerCase()}`);
    }

    return identifiers;
  }

  // The contact_keys using each identifier.
  ownersByIdentifier(
    rows: ImportContactRowDto[],
    identifiers: Map<string, Set<string>>,
  ) {
    const owners = new Map<string, string[]>();

    for (const { contactKey } of rows) {
      for (const identifier of identifiers.get(contactKey) ?? []) {
        owners.set(identifier, [...(owners.get(identifier) ?? []), contactKey]);
      }
    }

    return owners;
  }

  // Existing contacts, soft-deleted ones included, by identifier. A LinkedIn
  // URL is only unique among active contacts, so it can find two.
  async findExistingContacts(
    identifiers: Map<string, Set<string>>,
    manager: EntityManager,
  ) {
    const values = { email: [], mobile: [], linkedin: [] } as Record<
      string,
      string[]
    >;
    for (const identifier of new Set(
      [...identifiers.values()].flatMap((set) => [...set]),
    )) {
      const [kind, value] = this.splitIdentifier(identifier);
      values[kind].push(value);
    }

    const contacts = await this.contactsService.findAllByImportIdentifiers(
      {
        emails: values.email,
        mobiles: values.mobile,
        linkedinUrls: values.linkedin,
      },
      manager,
    );

    const contactsByIdentifier = new Map<string, ContactEntity[]>();
    for (const contact of contacts) {
      const contactIdentifiers = [
        ...(contact.emails ?? []).map(({ email }) => `email:${email}`),
        ...(contact.mobiles ?? []).map(({ mobile }) => `mobile:${mobile}`),
        ...(contact.linkedinUrl ? [`linkedin:${contact.linkedinUrl}`] : []),
      ];

      for (const identifier of contactIdentifiers) {
        const key = identifier.toLowerCase();
        contactsByIdentifier.set(key, [
          ...(contactsByIdentifier.get(key) ?? []),
          contact,
        ]);
      }
    }

    return contactsByIdentifier;
  }

  // The existing contact the row is for (none for a new contact), or why
  // the row can't be imported.
  matchContact(
    row: ImportContactRowDto,
    identifiers: Map<string, Set<string>>,
    owners: Map<string, string[]>,
    existingContacts: Map<string, ContactEntity[]>,
  ): ContactMatch {
    const rowIdentifiers = [...(identifiers.get(row.contactKey) ?? [])];
    if (rowIdentifiers.length === 0) {
      return { problem: 'has no email, phone or LinkedIn URL to identify it.' };
    }

    for (const identifier of rowIdentifiers) {
      const others = (owners.get(identifier) ?? []).filter(
        (contactKey) => contactKey !== row.contactKey,
      );

      if (others.length > 0) {
        const [, value] = this.splitIdentifier(identifier);
        return {
          problem: `${value} is also used by ${others.join(', ')} in this file.`,
        };
      }
    }

    const contacts = new Map(
      rowIdentifiers
        .flatMap((identifier) => existingContacts.get(identifier) ?? [])
        .map((contact) => [contact.contactId, contact]),
    );
    if (contacts.size > 1) {
      return {
        problem: `its emails, phones or LinkedIn URL belong to ${contacts.size} different existing contacts.`,
      };
    }

    const [contact] = contacts.values();
    if (!contact) return {};

    const role = contact.role.name.toLowerCase();
    if (!Object.values<string>(ContactImportRoleEnum).includes(role)) {
      return {
        problem: `matches an existing contact with the role "${contact.role.name}"; only candidates and employers can be imported.`,
      };
    }
    if (role !== (row.role as string)) {
      return {
        problem: `matches an existing ${role}, but the file says ${row.role}.`,
      };
    }

    return { contact };
  }

  // Fills the contact's empty columns from the file and restores it if it
  // was soft-deleted. Returns whether anything changed.
  async updateContact(
    contact: ContactEntity,
    row: ImportContactRowDto,
    manager: EntityManager,
  ) {
    const changes: ContactImportFields & { deletedAt?: null } = {};

    for (const [field, value] of Object.entries(this.contactFields(row))) {
      const key = field as keyof ContactImportFields;
      if (value !== undefined && contact[key] === null) {
        Object.assign(changes, { [key]: value });
      }
    }
    if (contact.deletedAt) changes.deletedAt = null;

    if (Object.keys(changes).length === 0) return false;

    await this.contactsService.updateForImport(
      contact.contactId,
      changes,
      manager,
    );
    return true;
  }

  contactFields(row: ImportContactRowDto): ContactImportFields {
    return {
      lastName: row.lastName,
      dob: row.dob,
      gender: row.gender,
      linkedinUrl: row.linkedinUrl,
      websiteUrl: row.websiteUrl,
      bio: row.bio,
      unverifiedSchoolName: row.schoolName,
    };
  }

  // Saves the rows of every other sheet for the contacts that were saved.
  async saveChildRows(
    workbook: ContactsImport,
    contactIds: Map<string, string>,
    languages: Pick<LanguageEntity, 'languageId' | 'name'>[],
    issues: DataImportIssue[],
    manager: EntityManager,
  ): Promise<DataImportSummary> {
    // Invalid Contacts rows included.
    const contactKeysInFile = new Set([
      ...workbook.contacts.rows.map((row) => row.contactKey),
      ...workbook.contacts.failures.flatMap(
        (failure) => this.contactKeyOf(failure) ?? [],
      ),
    ]);
    const link = <Row extends ImportContactChildRowDto>(
      sheet: ContactSheetImport<Row>,
    ) => this.linkToContacts(sheet, contactIds, contactKeysInFile, issues);

    this.checkOnePursuingEducation(workbook.educations, issues);

    const emails = link(workbook.emails).map(({ type, ...email }) => ({
      ...email,
      emailType: type,
    }));
    const mobiles = link(workbook.phones).map(({ type, ...mobile }) => ({
      ...mobile,
      mobileType: type,
    }));
    const employment = link(workbook.employment);
    const educations = link(workbook.educations).map(
      ({ schoolType, isCurrentlyPursuing, gpa, ...education }) => ({
        ...education,
        typeOfSchool: schoolType,
        isCurrentlyPersuing: isCurrentlyPursuing,
        gpa: gpa?.toString(),
      }),
    );
    const certifications = link(workbook.certifications);
    const contactLanguages = this.withLanguageIds(
      link(workbook.languages),
      languages,
    );
    const addresses = link(workbook.addresses);
    const references = link(workbook.references);

    return {
      emails: this.summarize(
        emails.length,
        await this.emailsService.importMany(emails, manager),
      ),
      mobileNumbers: this.summarize(
        mobiles.length,
        await this.mobileNumbersService.importMany(mobiles, manager),
      ),
      employmentHistories: this.summarize(
        employment.length,
        await this.contactEmploymentHistoriesService.importMany(
          employment,
          manager,
        ),
      ),
      educations: this.summarize(
        educations.length,
        await this.contactEducationsService.importMany(educations, manager),
      ),
      certifications: this.summarize(
        certifications.length,
        await this.contactCertificationsService.importMany(
          certifications,
          manager,
        ),
      ),
      languages: this.summarize(
        contactLanguages.length,
        await this.contactLanguagesService.importMany(
          contactLanguages,
          manager,
        ),
      ),
      addresses: this.summarize(
        addresses.length,
        await this.contactAddressesService.importMany(addresses, manager),
      ),
      references: this.summarize(
        references.length,
        await this.contactReferencesService.importMany(references, manager),
      ),
    };
  }

  // Gives each row the id of its contact. Rows of a contact_key missing
  // from the Contacts sheet are reported; rows of a contact that was flagged
  // or invalid are left out quietly, since the contact was reported.
  linkToContacts<Row extends ImportContactChildRowDto>(
    sheet: ContactSheetImport<Row>,
    contactIds: Map<string, string>,
    contactKeysInFile: Set<string>,
    issues: DataImportIssue[],
  ) {
    const linked: LinkedRow<Row>[] = [];

    for (const { contactKey, rowNumber, ...fields } of sheet.rows) {
      const contactId = contactIds.get(contactKey);

      if (contactId) {
        linked.push({ ...fields, contactId });
      } else if (!contactKeysInFile.has(contactKey)) {
        issues.push({
          sheet: sheet.name,
          row: rowNumber,
          key: contactKey,
          message: `contact_key "${contactKey}" is not in the Contacts sheet.`,
        });
      }
    }

    return linked;
  }

  // Only one education per contact can be currently pursuing; the others
  // are imported as not current.
  checkOnePursuingEducation(
    sheet: ContactsImport['educations'],
    issues: DataImportIssue[],
  ) {
    const pursuing = new Set<string>();

    for (const row of sheet.rows) {
      if (!row.isCurrentlyPursuing) continue;

      if (pursuing.has(row.contactKey)) {
        row.isCurrentlyPursuing = false;
        issues.push({
          sheet: sheet.name,
          row: row.rowNumber,
          key: row.contactKey,
          message:
            'Only one education per contact can be currently pursuing; imported as not current.',
        });
      }
      pursuing.add(row.contactKey);
    }
  }

  // Languages are saved under the language list's spelling, like the rest
  // of the app does (see ContactLanguagesService.create).
  withLanguageIds<Row extends { languageName: string }>(
    rows: Row[],
    languages: Pick<LanguageEntity, 'languageId' | 'name'>[],
  ) {
    const languagesByName = new Map(
      languages.map((language) => [language.name.toLowerCase(), language]),
    );

    return rows.map((row) => {
      const language = languagesByName.get(row.languageName.toLowerCase())!;
      return {
        ...row,
        languageId: language.languageId,
        languageName: language.name,
      };
    });
  }

  summarize(inFile: number, { inserted, restored }: ImportWriteResult) {
    return {
      inFile,
      inserted,
      restored,
      skipped: inFile - inserted - restored,
    };
  }

  toIssue(sheet: string, failure: ExcelRowFailure): DataImportIssue {
    return {
      sheet,
      row: failure.row,
      column: failure.attribute,
      key: this.contactKeyOf(failure),
      message: failure.errors.join(' '),
    };
  }

  // The failed row's contact_key as text, as its DTO would have read it.
  contactKeyOf(failure: ExcelRowFailure) {
    const { contactKey } = failure.values;
    return contactKey === undefined ? undefined : String(contactKey);
  }

  // "email:jane@example.com" -> ['email', 'jane@example.com']
  splitIdentifier(identifier: string) {
    const index = identifier.indexOf(':');
    return [identifier.slice(0, index), identifier.slice(index + 1)];
  }
}
