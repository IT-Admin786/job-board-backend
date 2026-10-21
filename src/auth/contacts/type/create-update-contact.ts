import { DeepPartial } from 'typeorm';

import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactCertificationEntity } from '@/auth/contact-certifications/entity';
import { ContactEducationEntity } from '@/auth/contact-educations/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactLanguageEntity } from '@/auth/contact-languages/entity';
import { ContactReferenceEntity } from '@/auth/contact-references/entity';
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

// Child rows saved alongside a contact. A list that is present replaces all
// of the contact's existing rows of that kind, a missing one is left as is.
export type ContactRelations = {
  addresses?: DeepPartial<ContactAddressEntity>[];
  educations?: DeepPartial<ContactEducationEntity>[];
  employmentHistories?: DeepPartial<ContactEmploymentHistoryEntity>[];
  certifications?: DeepPartial<ContactCertificationEntity>[];
  languages?: DeepPartial<ContactLanguageEntity>[];
  references?: DeepPartial<ContactReferenceEntity>[];
};

export type ContactCreateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
  relations?: ContactRelations;
};

export type ContactUpdateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
  onRemoveEmailsAndMobiles?: RemoveEmailsAndMobilesCallback;
  relations?: ContactRelations;
};
