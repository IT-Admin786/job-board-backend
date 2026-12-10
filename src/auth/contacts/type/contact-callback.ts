import { EntityManager } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';

export interface ContactEmailsAndMobiles {
  emails?: string[];
  mobiles?: string[];
}

export type CreateEmailsAndMobilesCallback = (
  manager: EntityManager,
  contact: ContactEntity,
  emailsAndMobiles: ContactEmailsAndMobiles,
) => Promise<void>;

// Called once with everything an update adds and removes, so the emails and
// mobiles can be replaced together (e.g. syncing the primary only once).
export type ReplaceEmailsAndMobilesCallback = (
  manager: EntityManager,
  contact: ContactEntity,
  changes: {
    added: ContactEmailsAndMobiles;
    removedIds: {
      emailIds: string[];
      mobileIds: string[];
    };
  },
) => Promise<void>;
