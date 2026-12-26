import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  DateColumn,
  EnumColumn,
  StringColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { VerificationTokenPurposeEnum } from '@/shared/types';

@Entity({ schema: 'auth', name: 'verification_tokens' })
@Index('IDX_VERIFICATION_TOKENS_DELETED_AT', ['deletedAt'])
@Index('UQ_VERIFICATION_TOKENS_TOKEN_HASH', ['tokenHash'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Index('IDX_VERIFICATION_TOKENS_CONTACT_PURPOSE', [
  'contactId',
  'purpose',
  'createdAt',
])
export class VerificationTokenEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'verification_token_id' })
  verificationTokenId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @StringColumn({ name: 'token_hash' })
  tokenHash: string;

  @EnumColumn({ name: 'purpose', enum: VerificationTokenPurposeEnum })
  purpose: VerificationTokenPurposeEnum;

  @DateColumn({ name: 'used_at', nullable: true })
  usedAt: Date | null;

  @DateColumn({ name: 'expires_at' })
  expiresAt: Date;

  @Column({ name: 'failed_attempts', type: 'integer', default: 0 })
  failedAttempts: number;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.verificationTokens, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
