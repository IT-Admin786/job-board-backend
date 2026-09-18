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

// Minimal fields for a resume-applicant Contact — no password, no
// mobileCountryCode (Affinda's phone is already a single formatted string,
// not split into calling-code + national-number the way the admin DTO is).
export interface CreateApplicantContactRepoDto {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string | null;
  alternateMobile: string | null;
  linkedinUrl: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  dob: Date | null;
  roleId: string;
}

// ContactsService.createApplicantContact's input — lastName is optionally
// null (a resume may lack one; it's stored as '' rather than fabricated).
export interface CreateApplicantContactInput {
  firstName: string;
  lastName: string | null;
  email: string;
  mobile: string | null;
  alternateMobile: string | null;
  linkedinUrl: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  dob: Date | null;
}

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
