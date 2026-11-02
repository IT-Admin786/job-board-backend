import { CreateContactLanguageDto } from '@/auth/contact-languages/dto';

// A contact language from the bulk contact import (see ContactsImporter),
// with the language list's spelling of its name.
export type ContactLanguageImport = Required<CreateContactLanguageDto> & {
  languageName: string;
};
