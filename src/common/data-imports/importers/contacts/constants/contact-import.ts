export const CONTACT_IMPORT_LIMITS = {
  maxContacts: 3000,
  maxRowsPerSheet: 20000,
  maxFileSize: 5 * 1024 * 1024,
};

// The workbook's sheets, linked by the contact_key column. Only Contacts is
// required.
export const CONTACT_IMPORT_SHEETS = {
  contacts: 'Contacts',
  emails: 'Emails',
  phones: 'Phones',
  employment: 'Employment',
  educations: 'Educations',
  certifications: 'Certifications',
  languages: 'Languages',
  addresses: 'Addresses',
  references: 'References',
};
