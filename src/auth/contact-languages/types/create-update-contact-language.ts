import { CreateContactLanguageDto } from '@/auth/contact-languages/dto';

export type ContactLanguageCreate = CreateContactLanguageDto & {
  languageName: string;
};

export type ContactLanguageUpdate = Partial<
  Omit<ContactLanguageCreate, 'contactId'>
>;
