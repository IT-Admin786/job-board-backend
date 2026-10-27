import { CreateContactReferenceDto } from '@/auth/contact-references/dto';
import { PointType } from '@/shared/types';

export type ContactReferenceCreate = Omit<
  CreateContactReferenceDto,
  'latitude' | 'longitude'
> & {
  location: PointType | null;
};

export type ContactReferenceUpdate = Partial<
  Omit<ContactReferenceCreate, 'contactId'>
>;
