import { CreateMobileNumberDto } from '@/auth/mobile-numbers/dto';

export type MobileNumberCreate = Omit<CreateMobileNumberDto, 'verified'> & {
  verifiedAt: Date | null;
};

export type MobileNumberUpdate = Partial<MobileNumberCreate>;
