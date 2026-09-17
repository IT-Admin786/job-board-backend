import { CreateContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';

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

// Candidate fields a parsed resume may enrich on the Contact matched by
// email — see ContactsService.syncFromResume. Deliberately excludes email:
// it's the matching key itself and a unique, verified login identifier,
// so it's never overwritten from unverified resume text.
export type UpdateContactCandidateFieldsInput = Partial<
  Pick<
    ContactEntity,
    | 'firstName'
    | 'lastName'
    | 'mobile'
    | 'alternateMobile'
    | 'linkedinUrl'
    | 'dob'
    | 'city'
    | 'state'
    | 'country'
    | 'postalCode'
  >
>;
