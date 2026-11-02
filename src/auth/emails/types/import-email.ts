import { CreateEmailDto } from '@/auth/emails/dto';

// An email from the bulk contact import (see ContactsImporter). Imported
// emails are not verified.
export type EmailImport = Required<Omit<CreateEmailDto, 'verified'>>;
