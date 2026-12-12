import { randomUUID } from 'node:crypto';
import {
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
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
  DataImportContext,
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
import { ContactImportOutcome } from './contact-import-outcome';
import { ContactImportResultExport } from './contact-import-result.export';
import { ContactSheetImport } from './contact-sheet.import';
import { ContactsImport } from './contacts.import';
import { ImportContactChildRowDto, ImportContactRowDto } from './dto';

// The existing contact a Contacts row is for, or why it can't be imported.
type ContactMatch = { contact?: ContactEntity; problem?: string };

// A child row with the id of its contact instead of its contact_key.
type LinkedRow<Row> = Omit<Row, 'contactKey' | 'rowNumber'> & {
  contactId: string;
};

// Where a row passed to a table came from.
type RowSource = { rowNumber: number; contactKey: string; contactId: string };

// The state of one import, shared by its steps.
type ImportRun = {
  workbook: ContactsImport;
  issues: DataImportIssue[];
  outcome: ContactImportOutcome;
  manager: EntityManager;
};

// How the rows of the other sheets find their contact.
type ContactLinks = {
  // contact_key -> id of each contact saved from the Contacts sheet.
  byKey: Map<string, string>;
  // Lowercased id -> id of each existing contact a row may name by its id.
  byId: Map<string, string>;
  // Lowercased ids of deleted contacts named by their id.
  deletedIds: Set<string>;
  // Keys of the Contacts sheet, invalid rows included.
  keysInFile: Set<string>;
};

@Injectable()
export class ContactsImporter implements DataImporter {
  private readonly logger = new Logger(ContactsImporter.name);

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
  // transaction, then builds the result files. Throws an HttpException with
  // a user-safe message when the whole file is rejected; problems with
  // single rows are returned as issues instead.
  async process(
    file: Buffer,
    { appUrl }: DataImportContext,
  ): Promise<DataImportResult> {
    const workbook = new ContactsImport();
    await this.excelService.import(workbook, file);

    const roleIds = await this.findRoleIds(workbook.contacts.rows);
    // Before the transaction: languages are a shared list, and
    // LanguagesService already handles two requests creating the same one.
    const languages = await this.languagesService.findOrCreateManyByNames(
      workbook.languages.rows.map((row) => row.languageName),
    );

    const issues: DataImportIssue[] = [];
    const outcome = new ContactImportOutcome();
    for (const sheet of workbook.allSheets()) {
      for (const failure of sheet.failures) {
        const issue = this.toIssue(sheet.name, failure);
        issues.push(issue);
        outcome.failed(sheet.name, issue.row, issue.message);
      }
    }

    const { summary, links } = await this.dataImportsService.transaction(
      DataTransferTypeEnum.CONTACTS,
      async (manager) => {
        const run: ImportRun = { workbook, issues, outcome, manager };
        const contactsById = await this.findContactsById(workbook, manager);
        const { contactIds, ...contacts } = await this.saveContacts(
          run,
          roleIds,
          contactsById,
        );
        const contactLinks = this.contactLinks(
          workbook,
          contactIds,
          contactsById,
        );
        const childSummary = await this.saveChildRows(
          run,
          contactLinks,
          languages,
        );

        return {
          summary: { contacts, ...childSummary },
          links: contactLinks,
        };
      },
    );

    return {
      totalRows: workbook.contacts.headed.length,
      issues,
      summary,
      ...(await this.resultFiles(workbook, outcome, links, appUrl)),
    };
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

  // Existing contacts - deleted ones included - named by their id as
  // contact_key, e.g. in an exported file or a result file, by lowercased
  // id.
  async findContactsById(workbook: ContactsImport, manager: EntityManager) {
    const ids = new Set<string>();
    for (const sheet of workbook.allSheets()) {
      for (const { contactKey } of sheet.rows) {
        if (isUUID(contactKey)) {
          ids.add(contactKey.toLowerCase());
        }
      }
    }

    const contacts = await this.contactsService.findAllByIdsForImport(
      [...ids],
      manager,
    );

    const contactsById = new Map<string, ContactEntity>();
    for (const contact of contacts) {
      contactsById.set(contact.contactId.toLowerCase(), contact);
    }
    return contactsById;
  }

  // Creates the new contacts, and fills in the existing ones. Returns the
  // contact id of every contact_key that was saved, and the counts of the
  // sheet's rows: every row is created, updated, unchanged (an existing
  // contact with nothing to fill in) or skipped (it is in the error file).
  async saveContacts(
    { workbook, issues, outcome, manager }: ImportRun,
    roleIds: Map<string, string>,
    contactsById: Map<string, ContactEntity>,
  ) {
    const sheet = workbook.contacts;
    const contactIds = new Map<string, string>();
    const counts = { created: 0, updated: 0, unchanged: 0 };
    const skip = (row: ImportContactRowDto, message: string) => {
      issues.push({
        sheet: sheet.name,
        row: row.rowNumber,
        key: row.contactKey,
        message,
      });
      outcome.failed(sheet.name, row.rowNumber, message);
    };
    const save = (row: ImportContactRowDto, contactId: string) => {
      contactIds.set(row.contactKey, contactId);
      outcome.imported(sheet.name, row.rowNumber, contactId);
    };

    const rows = this.withUniqueContactKeys(sheet.rows, skip);
    const identifiers = this.identifiersByContactKey(workbook);
    const owners = this.ownersByIdentifier(rows, identifiers);
    const existingContacts = await this.findExistingContacts(
      identifiers,
      manager,
    );
    // Every existing contact the file may write to is locked here, in id
    // order, before any is written. The later sheets (emails, phones, ...)
    // lock subsets of these again, which doesn't wait, so two imports with
    // overlapping contacts can't lock them in conflicting orders. New
    // contacts aren't visible to other transactions until commit.
    await this.contactsService.lockContactsForImport(
      [...contactsById.values(), ...[...existingContacts.values()].flat()].map(
        ({ contactId }) => contactId,
      ),
      manager,
    );
    const newContacts: ContactImportCreate[] = [];

    for (const row of rows) {
      const { contact, problem } = this.matchContact(
        row,
        identifiers,
        owners,
        existingContacts,
        contactsById,
      );

      // A problem is never an empty message.
      if (problem !== undefined) {
        skip(row, problem);
      } else if (contact !== undefined) {
        save(row, contact.contactId);
        if (await this.updateContact(contact, row, manager)) {
          counts.updated++;
        } else {
          counts.unchanged++;
        }
      } else {
        const contactId = randomUUID();
        save(row, contactId);
        counts.created++;
        newContacts.push({
          ...this.contactFields(row),
          contactId,
          firstName: row.firstName,
          roleId: this.roleIdOf(roleIds, row.role),
        });
      }
    }

    await this.contactsService.createManyForImport(newContacts, manager);

    // Invalid rows included, so skipped matches the error file.
    const inFile = sheet.headed.length;
    return {
      contactIds,
      inFile,
      ...counts,
      skipped: inFile - counts.created - counts.updated - counts.unchanged,
    };
  }

  // Keeps the first row of each contact_key and skips the others.
  withUniqueContactKeys(
    rows: ImportContactRowDto[],
    skip: (row: ImportContactRowDto, message: string) => void,
  ) {
    const seen = new Set<string>();

    return rows.filter((row) => {
      if (seen.has(row.contactKey)) {
        skip(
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
      if (linkedinUrl !== undefined && linkedinUrl !== '') {
        add(contactKey, `linkedin:${linkedinUrl.toLowerCase()}`);
      }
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
        ...((contact.linkedinUrl ?? '') !== ''
          ? [`linkedin:${contact.linkedinUrl}`]
          : []),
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
  // the row can't be imported. A contact_key that is an existing contact's
  // id names that contact.
  matchContact(
    row: ImportContactRowDto,
    identifiers: Map<string, Set<string>>,
    owners: Map<string, string[]>,
    existingContacts: Map<string, ContactEntity[]>,
    contactsById: Map<string, ContactEntity>,
  ): ContactMatch {
    const contactById = contactsById.get(row.contactKey.toLowerCase());
    const rowIdentifiers = [...(identifiers.get(row.contactKey) ?? [])];
    if (rowIdentifiers.length === 0 && contactById === undefined) {
      return {
        problem:
          'This contact has no email, phone or LinkedIn URL to identify it.',
      };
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
    if (contactById !== undefined) {
      contacts.set(contactById.contactId, contactById);
    }
    if (contacts.size > 1) {
      return {
        problem: `Its contact_key, emails, phones or LinkedIn URL belong to ${contacts.size} different existing contacts.`,
      };
    }

    if (contacts.size === 0) {
      return {};
    }

    const [contact] = contacts.values();

    if (contact.deletedAt !== null) {
      return { problem: 'Matches a deleted contact, so it was not imported.' };
    }

    const role = contact.role.name.toLowerCase();
    if (!Object.values<string>(ContactImportRoleEnum).includes(role)) {
      return {
        problem: `Matches an existing contact with the role "${contact.role.name}"; only candidates and employers can be imported.`,
      };
    }
    if (role !== (row.role as string)) {
      return {
        problem: `Matches an existing ${role}, but the file says ${row.role}.`,
      };
    }

    return { contact };
  }

  // Fills the contact's empty columns from the file. Returns whether
  // anything changed.
  async updateContact(
    contact: ContactEntity,
    row: ImportContactRowDto,
    manager: EntityManager,
  ) {
    const changes: ContactImportFields = {};

    for (const [field, value] of Object.entries(this.contactFields(row))) {
      const key = field as keyof ContactImportFields;
      // Typed as always set, but contactFields() leaves missing cells
      // undefined.
      if ((value as unknown) !== undefined && contact[key] === null) {
        Object.assign(changes, { [key]: value });
      }
    }

    if (Object.keys(changes).length === 0) {
      return false;
    }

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
      // Like the other columns, only fills a contact without it, so an
      // import never turns Do Not Disturb off.
      dndAt: row.dnd ? new Date() : undefined,
    };
  }

  // A row of another sheet belongs to the contact saved from the Contacts
  // sheet under its contact_key or, when the key is not in the Contacts
  // sheet, to the existing contact whose id it is.
  contactLinks(
    workbook: ContactsImport,
    contactIds: Map<string, string>,
    contactsById: Map<string, ContactEntity>,
  ): ContactLinks {
    const keysInFile = new Set<string>();
    for (const row of workbook.contacts.rows) {
      keysInFile.add(row.contactKey);
    }
    for (const failure of workbook.contacts.failures) {
      const contactKey = this.contactKeyOf(failure);
      if (contactKey !== undefined) {
        keysInFile.add(contactKey);
      }
    }

    const byId = new Map<string, string>();
    const deletedIds = new Set<string>();
    for (const [id, contact] of contactsById) {
      if (keysInFile.has(contact.contactId) || keysInFile.has(id)) {
        continue;
      }

      if (contact.deletedAt !== null) {
        deletedIds.add(id);
      } else {
        byId.set(id, contact.contactId);
      }
    }

    return { byKey: contactIds, byId, deletedIds, keysInFile };
  }

  // Saves the rows of every other sheet for the contacts that were saved.
  async saveChildRows(
    run: ImportRun,
    links: ContactLinks,
    languages: Pick<LanguageEntity, 'languageId' | 'name'>[],
  ): Promise<DataImportSummary> {
    const { workbook, manager } = run;
    const save = <Row extends ImportContactChildRowDto, Import>(
      sheet: ContactSheetImport<Row>,
      toImport: (row: LinkedRow<Row>) => Import,
      write: (
        rows: Import[],
        manager: EntityManager,
      ) => Promise<ImportWriteResult>,
    ) => this.saveSheet(run, links, sheet, toImport, write);

    // Languages are saved under the language list's spelling, like the rest
    // of the app does (see ContactLanguagesService.create).
    const languagesByName = new Map(
      languages.map((language) => [language.name.toLowerCase(), language]),
    );

    this.checkOnePursuingEducation(workbook.educations, run.issues);

    return {
      emails: await save(
        workbook.emails,
        ({ type, ...email }) => ({ ...email, emailType: type }),
        (rows) => this.emailsService.importMany(rows, manager),
      ),
      mobileNumbers: await save(
        workbook.phones,
        ({ type, ...mobile }) => ({ ...mobile, mobileType: type }),
        (rows) => this.mobileNumbersService.importMany(rows, manager),
      ),
      employmentHistories: await save(
        workbook.employment,
        (row) => row,
        (rows) =>
          this.contactEmploymentHistoriesService.importMany(rows, manager),
      ),
      educations: await save(
        workbook.educations,
        ({ schoolType, isCurrentlyPursuing, gpa, ...education }) => ({
          ...education,
          typeOfSchool: schoolType,
          isCurrentlyPersuing: isCurrentlyPursuing,
          gpa: gpa?.toString(),
        }),
        (rows) => this.contactEducationsService.importMany(rows, manager),
      ),
      certifications: await save(
        workbook.certifications,
        (row) => row,
        (rows) => this.contactCertificationsService.importMany(rows, manager),
      ),
      languages: await save(
        workbook.languages,
        (row) => {
          // Validated against the language list before the transaction.
          const language = languagesByName.get(row.languageName.toLowerCase());
          if (language === undefined) {
            throw new Error(`Language ${row.languageName} was not loaded`);
          }
          return {
            ...row,
            languageId: language.languageId,
            languageName: language.name,
          };
        },
        (rows) => this.contactLanguagesService.importMany(rows, manager),
      ),
      addresses: await save(
        workbook.addresses,
        (row) => row,
        (rows) => this.contactAddressesService.importMany(rows, manager),
      ),
      references: await save(
        workbook.references,
        (row) => row,
        (rows) => this.contactReferencesService.importMany(rows, manager),
      ),
    };
  }

  // Links one sheet's rows to their contacts, writes them, and records what
  // happened to each row.
  async saveSheet<Row extends ImportContactChildRowDto, Import>(
    { issues, outcome, manager }: ImportRun,
    links: ContactLinks,
    sheet: ContactSheetImport<Row>,
    toImport: (row: LinkedRow<Row>) => Import,
    write: (
      rows: Import[],
      manager: EntityManager,
    ) => Promise<ImportWriteResult>,
  ) {
    const rows: Import[] = [];
    const sources: RowSource[] = [];

    for (const { contactKey, rowNumber, ...fields } of sheet.rows) {
      const contactId = this.contactIdOf(links, contactKey);

      // A contact id is never empty.
      if (contactId !== undefined) {
        rows.push(toImport({ ...fields, contactId }));
        sources.push({ rowNumber, contactKey, contactId });
      } else if (links.keysInFile.has(contactKey)) {
        // The contact was reported in the Contacts sheet; the row only goes
        // to the error file, to be uploaded again with it.
        outcome.failed(
          sheet.name,
          rowNumber,
          `Not imported because the contact "${contactKey}" was not imported; see its row in the Contacts sheet.`,
        );
      } else {
        const message = links.deletedIds.has(contactKey.toLowerCase())
          ? `contact_key "${contactKey}" is a deleted contact.`
          : `contact_key "${contactKey}" is not in the Contacts sheet, nor the id of an existing contact.`;
        issues.push({
          sheet: sheet.name,
          row: rowNumber,
          key: contactKey,
          message,
        });
        outcome.failed(sheet.name, rowNumber, message);
      }
    }

    const { created, skipped } = await write(rows, manager);

    const skippedIndexes = new Set<number>();
    for (const { index, message } of skipped) {
      const { rowNumber, contactKey } = sources[index];
      skippedIndexes.add(index);
      issues.push({
        sheet: sheet.name,
        row: rowNumber,
        key: contactKey,
        message,
      });
      outcome.failed(sheet.name, rowNumber, message);
    }
    for (const [index, { rowNumber, contactId }] of sources.entries()) {
      if (!skippedIndexes.has(index)) {
        outcome.imported(sheet.name, rowNumber, contactId);
      }
    }

    // Rows that are invalid or have no contact included, so skipped matches
    // the error file.
    const inFile = sheet.headed.length;
    return { inFile, created, skipped: inFile - created };
  }

  // Only one education per contact can be currently pursuing; the others
  // are imported as not current.
  checkOnePursuingEducation(
    sheet: ContactsImport['educations'],
    issues: DataImportIssue[],
  ) {
    const pursuing = new Set<string>();

    for (const row of sheet.rows) {
      if (!row.isCurrentlyPursuing) {
        continue;
      }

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

  // The imported file and the error file. The rows are saved by now, so a
  // file that can't be built is logged and left out rather than failing
  // the import.
  async resultFiles(
    workbook: ContactsImport,
    outcome: ContactImportOutcome,
    links: ContactLinks,
    appUrl: string | null,
  ): Promise<Pick<DataImportResult, 'importedFile' | 'errorFile'>> {
    const result = new ContactImportResultExport(
      workbook,
      outcome,
      (contactKey) => this.contactIdOf(links, contactKey),
      appUrl,
    );

    try {
      return {
        importedFile:
          result.importedRows > 0
            ? {
                file: await this.excelService.raw(result.imported()),
                rows: result.importedRows,
              }
            : null,
        errorFile:
          result.errorRows > 0
            ? {
                file: await this.excelService.raw(result.errors()),
                rows: result.errorRows,
              }
            : null,
      };
    } catch (error) {
      this.logger.error(
        `The result files of a contacts import could not be built: ${error instanceof Error ? error.stack : String(error)}`,
      );
      return { importedFile: null, errorFile: null };
    }
  }

  // Every role in the file was found before the transaction (see process()).
  roleIdOf(roleIds: Map<string, string>, role: string) {
    const roleId = roleIds.get(role);
    if (roleId === undefined) {
      throw new Error(`Role ${role} was not loaded`);
    }
    return roleId;
  }

  // The id of the contact a row of another sheet belongs to: the one saved
  // under its contact_key, or the existing contact whose id the key is.
  contactIdOf(links: ContactLinks, contactKey: string) {
    return (
      links.byKey.get(contactKey) ?? links.byId.get(contactKey.toLowerCase())
    );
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
    // Typed as always set, but a row without the cell has none.
    return (contactKey as unknown) === undefined
      ? undefined
      : String(contactKey);
  }

  // "email:jane@example.com" -> ['email', 'jane@example.com']
  splitIdentifier(identifier: string) {
    const index = identifier.indexOf(':');
    return [identifier.slice(0, index), identifier.slice(index + 1)];
  }
}
