import { CreateContactCertificationDto } from '@/auth/contact-certifications/dto';

// A certification from the bulk contact import (see ContactsImporter). The
// file names the area instead of sending its id. Dates are 'YYYY-MM-DD'.
export type ContactCertificationImport = Omit<
  CreateContactCertificationDto,
  'certificationAreaId'
> & {
  certificationArea: string;
  doesNotExpire: boolean;
};
