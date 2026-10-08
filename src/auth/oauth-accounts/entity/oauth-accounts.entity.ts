import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { OauthProviderEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'oauth-accounts' })
@Index('IDX_OAUTH_ACCOUNTS_DELETED_AT', ['deletedAt'])
// A provider user id is only unique within its provider.
@Index(
  'UQ_OAUTH_ACCOUNTS_PROVIDER_PROVIDER_USER_ID',
  ['provider', 'providerUserId'],
  {
    unique: true,
    where: `"deleted_at" IS NULL`,
  },
)
export class OauthAccountEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'oauth_account_id' })
  oauthAccountId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @Column({ name: 'provider', type: 'enum', enum: OauthProviderEnum })
  provider: OauthProviderEnum;

  // Provider's own user id — not a uuid (e.g. Google's `sub` is a 21-digit number), so stored as an opaque string.
  @StringColumn({ name: 'provider_user_id' })
  providerUserId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.oauthAccounts, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
