export enum GenderEnum {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY',
  OTHER = 'OTHER',
}

// A row a bulk import did not create: its index in the rows passed in, and
// why, in words the data team can act on.
export interface ImportSkippedRow {
  index: number;
  message: string;
}

// What a bulk import did with its rows: every row is either created or
// skipped with a reason.
export interface ImportWriteResult {
  created: number;
  skipped: ImportSkippedRow[];
}

// The only roles a bulk import may assign - matches the role names in
// '@/shared/constants/role'.
export enum ContactImportRoleEnum {
  CANDIDATE = 'candidate',
  EMPLOYER = 'employer',
}

// Kind of file a candidate keeps on their profile (auth.contact_documents).
export enum ContactDocumentTypeEnum {
  RESUME = 'RESUME',
  COVER_LETTER = 'COVER_LETTER',
  CERTIFICATE = 'CERTIFICATE',
  OTHER = 'OTHER',
}

// Sections of a candidate profile counted in the profile completion.
export enum CandidateProfileSectionEnum {
  CONTACT_INFORMATION = 'contactInformation',
  RESUME = 'resume',
  WORK_EXPERIENCE = 'workExperience',
}

// Profile completion of a candidate, computed from their saved data.
export interface CandidateProfileCompletion {
  percentage: number;
  completedSections: CandidateProfileSectionEnum[];
  pendingSections: CandidateProfileSectionEnum[];
}

// How a candidate prefers to be contacted, on their profile and on a job
// application.
export enum PreferredContactMethod {
  EMAIL = 'email',
  MOBILE = 'mobile',
  BOTH = 'both',
}
