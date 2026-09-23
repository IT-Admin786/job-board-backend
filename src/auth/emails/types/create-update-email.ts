import { CreateEmailDto } from '@/auth/emails/dto';

export type EmailCreate = Omit<CreateEmailDto, 'verified'> & {
  verifiedAt: Date | null;
};

export type EmailUpdate = Partial<EmailCreate>;
