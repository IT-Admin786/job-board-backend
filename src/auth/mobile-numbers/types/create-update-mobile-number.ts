import { CreateMobileNumberDto } from '@/auth/mobile-numbers/dto';

export type MobileNumberCreate = Omit<CreateMobileNumberDto, 'verified'> & {
  verifiedAt: Date | null;
  isPrimary?: boolean;
};

export type MobileNumberUpdate = Partial<MobileNumberCreate>;
