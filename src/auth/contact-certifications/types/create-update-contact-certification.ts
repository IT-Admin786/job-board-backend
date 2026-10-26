import { CreateContactCertificationDto } from '@/auth/contact-certifications/dto';

export type ContactCertificationCreate = CreateContactCertificationDto & {
  certificationArea: string;
};

export type ContactCertificationUpdate = Partial<
  Omit<ContactCertificationCreate, 'contactId'>
>;
