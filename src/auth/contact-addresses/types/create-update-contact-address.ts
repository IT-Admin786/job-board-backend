import { CreateContactAddressDto } from '@/auth/contact-addresses/dto';
import { PointType } from '@/shared/types';

export type ContactAddressCreate = Omit<
  CreateContactAddressDto,
  'latitude' | 'longitude'
> & {
  location: PointType | null;
};

export type ContactAddressUpdate = Partial<
  Omit<ContactAddressCreate, 'contactId'>
>;
