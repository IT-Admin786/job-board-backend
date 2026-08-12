import { CreateContactDto } from '@/auth/contacts/dto';

export interface CreateContactRepoDto extends Omit<
  CreateContactDto,
  'password'
> {
  passwordHash: string;
  deactivatedAt: Date | null;
}

export type UpdateContactRepoDto = Partial<
  Omit<CreateContactRepoDto, 'passwordHash'>
>;

export interface ContactUniqueFields {
  email?: string;
  alternateEmail?: string;
  workEmail?: string;
  alternateWorkEmail?: string;
  mobile?: string;
  alternateMobile?: string;
  workMobile?: string;
}
