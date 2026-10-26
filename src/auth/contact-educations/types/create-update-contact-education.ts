import { CreateContactEducationDto } from '@/auth/contact-educations/dto';

export type ContactEducationCreate = CreateContactEducationDto & {
  typeOfSchool: string | null;
};

export type ContactEducationUpdate = Partial<
  Omit<ContactEducationCreate, 'contactId'>
>;
