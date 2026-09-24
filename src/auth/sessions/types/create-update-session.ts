import { CreateSessionDto } from '@/auth/sessions/dto';

export type SessionCreate = Omit<CreateSessionDto, 'revoked'> & {
  revokedAt: Date | null;
};

export type SessionUpdate = Partial<SessionCreate>;
