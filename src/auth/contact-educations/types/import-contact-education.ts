import { CreateContactEducationDto } from '@/auth/contact-educations/dto';

// An education from the bulk contact import (see ContactsImporter). The file
// names the type of school instead of sending its id. Dates are 'YYYY-MM-DD'.
export type ContactEducationImport = Omit<
  CreateContactEducationDto,
  'typeOfSchoolId'
> & {
  typeOfSchool?: string;
  isCurrentlyPersuing: boolean;
};
