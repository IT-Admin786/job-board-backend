import { CreateContactDto } from '@/auth/contacts/dto';
import {
  CreateEmailsAndMobilesCallback,
  RemoveEmailsAndMobilesCallback,
} from './contact-callback';

export type ContactCreate = Omit<
  CreateContactDto,
  'emails' | 'password' | 'mobiles' | 'deactivated' | 'lastName'
> & {
  lastName?: string | null;
  schoolId?: string | null;
  unverifiedSchoolName?: string | null;
  passwordHash: string | null;
  deactivatedAt: Date | null;
};

export type ContactUpdate = Partial<ContactCreate>;

export type ContactCreateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
};

export type ContactUpdateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
  onRemoveEmailsAndMobiles?: RemoveEmailsAndMobilesCallback;
};
