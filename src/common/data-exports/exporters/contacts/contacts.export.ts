import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
import { ContactEntity } from '@/auth/contacts/entity';
import { EmailEntity } from '@/auth/emails/entity';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import { ExportContactDto } from '@/common/data-exports/dto';
import { ContactExportRepository } from '@/common/data-exports/repository';
import { ContactImportInstructionsSheet } from '@/common/data-imports/importers';
import {
  CONTACT_IMPORT_COLUMNS,
  CONTACT_IMPORT_INSTRUCTIONS_SHEET,
  CONTACT_IMPORT_SHEETS,
} from '@/common/data-imports/importers/contacts/constants';
import type { PointType, WithMultipleSheets } from '@/shared/types';
import { ContactExportSheet } from './contact-export-sheet.export';

// [longitude, latitude]
const latitudeOf = (item: { location: PointType | null }) =>
  item.location?.coordinates[1];
const longitudeOf = (item: { location: PointType | null }) =>
  item.location?.coordinates[0];

// The contacts matching the contact list's filters, with their rows in
// every other table, laid out like the import template:
//
//   const contactsExport = new ContactsExport(contactExportRepository, dto);
//   return this.excelService.download(contactsExport, 'contacts.xlsx');
export class ContactsExport implements WithMultipleSheets {
  readonly contacts: ContactExportSheet<ContactEntity>;

  constructor(
    private readonly repository: ContactExportRepository,
    private readonly dto: ExportContactDto,
  ) {
    this.contacts = new ContactExportSheet(
      CONTACT_IMPORT_COLUMNS.contacts,
      repository.contactsQuery(dto),
      {
        role: (contact) => contact.role?.name.toLowerCase(),
        school_name: (contact) =>
          contact.school?.name ?? contact.unverifiedSchoolName,
        dnd: (contact) => contact.dndAt !== null,
      },
    );
  }

  sheets() {
    const { repository, dto } = this;

    return {
      [CONTACT_IMPORT_SHEETS.contacts]: this.contacts,
      [CONTACT_IMPORT_SHEETS.emails]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.emails,
        repository.childRowsQuery(EmailEntity, 'emailId', dto),
        { type: (email) => email.emailType },
      ),
      [CONTACT_IMPORT_SHEETS.phones]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.phones,
        repository.childRowsQuery(MobileNumberEntity, 'mobileId', dto),
        { type: (mobile) => mobile.mobileType },
      ),
      [CONTACT_IMPORT_SHEETS.employment]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.employment,
        repository.childRowsQuery(
          ContactEmploymentHistoryEntity,
          'contactEmploymentHistoryId',
          dto,
        ),
      ),
      [CONTACT_IMPORT_SHEETS.educations]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.educations,
        repository.childRowsQuery(
          ContactEducationEntity,
          'contactEducationId',
          dto,
        ),
        {
          school_type: (education) => education.typeOfSchool,
          is_currently_pursuing: (education) => education.isCurrentlyPersuing,
          gpa: (education) =>
            education.gpa === null ? null : Number(education.gpa),
        },
      ),
      [CONTACT_IMPORT_SHEETS.certifications]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.certifications,
        repository.childRowsQuery(
          ContactCertificationEntity,
          'contactCertificationId',
          dto,
        ),
      ),
      [CONTACT_IMPORT_SHEETS.languages]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.languages,
        repository.childRowsQuery(
          ContactLanguageEntity,
          'contactLanguageId',
          dto,
        ),
      ),
      [CONTACT_IMPORT_SHEETS.addresses]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.addresses,
        repository.childRowsQuery(
          ContactAddressEntity,
          'contactAddressId',
          dto,
        ),
        {
          latitude: (address) => latitudeOf(address),
          longitude: (address) => longitudeOf(address),
        },
      ),
      [CONTACT_IMPORT_SHEETS.references]: new ContactExportSheet(
        CONTACT_IMPORT_COLUMNS.references,
        repository.childRowsQuery(
          ContactReferenceEntity,
          'contactReferenceId',
          dto,
        ),
        {
          latitude: (address) => latitudeOf(address),
          longitude: (address) => longitudeOf(address),
        },
      ),
      [CONTACT_IMPORT_INSTRUCTIONS_SHEET]: new ContactImportInstructionsSheet(),
    };
  }
}
