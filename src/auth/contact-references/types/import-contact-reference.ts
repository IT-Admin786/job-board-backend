import { CreateContactReferenceDto } from '@/auth/contact-references/dto';

// A reference from the bulk contact import (see ContactsImporter). The
// location is built from the coordinates. Dates are 'YYYY-MM-DD'.
export type ContactReferenceImport = CreateContactReferenceDto;
