import { EntityManager } from 'typeorm';

import { CreateContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { PreferredContactMethod } from '@/shared/types';
import {
  CreateEmailsAndMobilesCallback,
  RemoveEmailsAndMobilesCallback,
} from './contact-callback';

export type ContactCreate = Omit<
  CreateContactDto,
  | 'emails'
  | 'password'
  | 'mobiles'
  | 'deactivated'
  | 'dnd'
  | 'lastName'
  | 'schoolId'
> & {
  lastName?: string | null;
  schoolId?: string | null;
  unverifiedSchoolName?: string | null;
  passwordHash: string | null;
  deactivatedAt: Date | null;
  dndAt?: Date | null;
  preferredContactMethod?: PreferredContactMethod | null;
};

// City, state and ZIP from the candidate profile, saved on their address.
export type CandidateLocation = {
  city: string;
  state: string;
  zipCode: string;
};

export type ContactUpdate = Partial<ContactCreate>;

// What a candidate or employer changes on their own profile.
export type ProfileUpdate = {
  fields: ContactUpdate;
  mobile?: string;
  location?: CandidateLocation;
  profileImage?: Express.Multer.File;
  // Throws when the contact's role may not make the update.
  checkRole: (contact: { role?: RoleEntity | null }) => void;
};

// The values ContactsService.fillBlankFields() sets where the contact has
// none. Null or empty values are skipped.
export type ContactBlankFields = Partial<
  Pick<ContactEntity, 'lastName' | 'gender' | 'linkedinUrl'>
> & { mobile?: string | null };

export type ContactCreateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
  // Runs in the transaction before the contact is saved.
  onBeforeCreate?: (manager: EntityManager) => Promise<void>;
};

export type ContactUpdateOptions = {
  onCreateEmailsAndMobiles?: CreateEmailsAndMobilesCallback;
  onRemoveEmailsAndMobiles?: RemoveEmailsAndMobilesCallback;
  // Gets the contact as saved, once its row is locked and before it changes.
  // Awaited; throwing rolls the update back.
  onLocked?: (
    current: ContactEntity,
    manager: EntityManager,
  ) => void | Promise<void>;
  // Gets the contact as saved, once its row is locked (after onLocked), and
  // returns more fields to write along with the update's own. For writes
  // that depend on the committed row, such as filling only blank fields.
  getFieldsDynamically?: (
    current: ContactEntity,
    manager: EntityManager,
  ) => ContactUpdate | Promise<ContactUpdate>;
  // Runs last, inside the same transaction as the contact update.
  onUpdated?: (
    manager: EntityManager,
    mobilesChanged: boolean,
  ) => Promise<void>;
};
