import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { OauthProviderEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'oauth-accounts' })
@Index('IDX_OAUTH_ACCOUNTS_DELETED_AT', ['deletedAt'])
@Index('UQ_OAUTH_ACCOUNTS_PROVIDER_USER_ID', ['providerUserId'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class OauthAccountEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'oauth_account_id' })
  oauthAccountId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @Column({ name: 'provider', type: 'enum', enum: OauthProviderEnum })
  provider: OauthProviderEnum;

  @UuidColumn({ name: 'provider_user_id' })
  providerUserId: string;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.oauthAccounts, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
