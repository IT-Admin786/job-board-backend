import { CreateContactEmploymentHistoryDto } from '@/auth/contact-employment-histories/dto';

// An employment history from the bulk contact import (see ContactsImporter).
// The file names the school instead of sending its id. Dates are
// 'YYYY-MM-DD'.
export type ContactEmploymentHistoryImport = Omit<
  CreateContactEmploymentHistoryDto,
  'schoolId'
> & {
  schoolName: string;
  currentlyWorking: boolean;
  canContactEmployer: boolean;
};
