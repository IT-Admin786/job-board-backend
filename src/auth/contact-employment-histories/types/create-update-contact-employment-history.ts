import { CreateContactEmploymentHistoryDto } from '@/auth/contact-employment-histories/dto';

export type ContactEmploymentHistoryCreate =
  CreateContactEmploymentHistoryDto & {
    schoolName: string;
  };

export type ContactEmploymentHistoryUpdate = Partial<
  Omit<ContactEmploymentHistoryCreate, 'contactId'>
>;
