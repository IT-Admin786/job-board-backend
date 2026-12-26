import { CreateVerificationTokenDto } from '@/auth/verification-tokens/dto';

export type VerificationTokenCreate = Omit<
  CreateVerificationTokenDto,
  'used'
> & {
  usedAt: Date | null;
};

export type VerificationTokenUpdate = Partial<VerificationTokenCreate>;

// At most one token per cooldown, and dailyMax in 24 hours.
export type TokenLimits = { cooldownMinutes: number; dailyMax: number };
export type TokenLimitExceeded = 'cooldown' | 'daily';
