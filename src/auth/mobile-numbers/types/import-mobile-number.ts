import { CreateMobileNumberDto } from '@/auth/mobile-numbers/dto';

// A mobile number from the bulk contact import (see ContactsImporter).
// Imported mobile numbers are not verified.
export type MobileNumberImport = Required<
  Omit<CreateMobileNumberDto, 'verified'>
>;

// An imported mobile number as it's inserted.
export type MobileNumberImportRow = MobileNumberImport & { isPrimary: boolean };
