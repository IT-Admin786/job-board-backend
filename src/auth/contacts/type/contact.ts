import { CreateContactDto } from '@/auth/contacts/dto';

export interface CreateContactRepoDto extends Omit<
  CreateContactDto,
  'password'
> {
  passwordHash: string;
  deactivatedAt: Date | null;
}

// The single generic type for ContactRepository.update()'s partial-update
// dto — covers both the admin update flow and resume-driven candidate-field
// enrichment (see ResumeService.syncContact), so no separate specialized
// update type is needed. `dob` is overridden to `Date` (rather than the
// admin DTO's ISO string) since that's what callers actually have in hand;
// linkedinUrl is a resume-only Contact column not present on
// CreateContactDto. city/state/country/postalCode are NOT here — those live
// on ContactAddressEntity (see ContactAddressesService), never duplicated
// onto Contact. Still permits `email` (the admin flow legitimately updates
// it) — but the resume-sync caller must never set it, since email is that
// flow's matching key and a verified login identifier that must never be
// overwritten from unverified resume text.
export type UpdateContactRepoDto = Partial<
  Omit<CreateContactRepoDto, 'passwordHash' | 'dob'>
> & {
  dob?: Date;
  linkedinUrl?: string;
};

// Minimal fields for a resume-applicant Contact — no password, no
// mobileCountryCode (Affinda's phone is already a single formatted string,
// not split into calling-code + national-number the way the admin DTO is).
// A field absent from the parsed resume is `undefined` (never fabricated),
// matching CreateContactDto's own optional-field convention. Address fields
// (city/state/country/postalCode) are NOT here — see ResumeAddressFieldsDto.
export interface CreateApplicantContactRepoDto {
  firstName: string;
  lastName: string;
  email: string;
  mobile?: string;
  alternateMobile?: string;
  linkedinUrl?: string;
  dob?: Date;
  roleId: string;
}

// ContactsService.createApplicantContact's input — lastName is optionally
// null (a resume may lack one; it's stored as '' rather than fabricated).
export interface CreateApplicantContactInput {
  firstName: string;
  lastName: string | null;
  email: string;
  mobile?: string;
  alternateMobile?: string;
  linkedinUrl?: string;
  dob?: Date;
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
