import { SaveEmployerAccountDto } from '@/auth/contacts/dto';
import { GenderEnum } from '@/shared/types';

export interface CreateApplicantContactInput {
  firstName: string;
  lastName: string | null;
  email: string;
  mobile?: string;
  gender?: GenderEnum;
  alternateMobile?: string;
  linkedinUrl?: string;
  dob?: string;
}

export interface CreateEmployerContactInput extends CreateApplicantContactInput {
  gender?: GenderEnum;
  unverifiedSchoolName?: string;
}

export interface ContactUniqueFields {
  emails?: string[];
  mobiles?: string[];
  linkedinUrl?: string;
}

export type EmployerProfile = Omit<
  SaveEmployerAccountDto,
  'workEmail' | 'mobile'
>;
