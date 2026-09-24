import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { DateColumn, StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'auth', name: 'sessions' })
@Index('IDX_SESSIONS_DELETED_AT', ['deletedAt'])
@Index('UQ_SESSIONS_REFRESH_TOKEN_HASH', ['refreshTokenHash'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class SessionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'session_id' })
  sessionId: string;

  @UuidColumn({ name: 'contact_id' })
  contactId: string;

  @StringColumn({ name: 'refresh_token_hash' })
  refreshTokenHash: string;

  @DateColumn({ name: 'expires_at' })
  expiresAt: Date;

  @DateColumn({ name: 'revoked_at', nullable: true })
  revokedAt: Date | null;

  // Relations

  @ManyToOne(() => ContactEntity, (contact) => contact.sessions, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'contact_id' })
  contact: ContactEntity;
}
