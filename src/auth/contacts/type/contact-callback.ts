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

export type RemoveEmailsAndMobilesCallback = (
  manager: EntityManager,
  removedIds: {
    emailIds: string[];
    mobileIds: string[];
  },
) => Promise<void>;
