import { CreateVerificationTokenDto } from '@/auth/verification-tokens/dto';

export type VerificationTokenCreate = Omit<
  CreateVerificationTokenDto,
  'used'
> & {
  usedAt: Date | null;
};

export type VerificationTokenUpdate = Partial<VerificationTokenCreate>;
