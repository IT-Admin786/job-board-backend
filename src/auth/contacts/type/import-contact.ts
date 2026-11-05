import { CreateContactDto } from '@/auth/contacts/dto';

// Contacts from the bulk contact import (see ContactsImporter).

// The emails, mobiles and LinkedIn URLs existing contacts are looked up by.
export interface ContactImportIdentifiers {
  emails: string[];
  mobiles: string[];
  linkedinUrls: string[];
}

// The columns a file may fill in. Dates are 'YYYY-MM-DD'.
export type ContactImportFields = Pick<
  CreateContactDto,
  'lastName' | 'dob' | 'gender' | 'linkedinUrl' | 'bio'
> & {
  websiteUrl?: string;
  unverifiedSchoolName?: string;
  dndAt?: Date;
};

export type ContactImportCreate = ContactImportFields &
  Pick<CreateContactDto, 'firstName' | 'roleId'> & {
    contactId: string;
  };
