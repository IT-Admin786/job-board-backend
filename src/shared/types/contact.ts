export enum GenderEnum {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY',
  OTHER = 'OTHER',
}

// What a bulk import statement did with its rows; the rest were duplicates.
export interface ImportWriteResult {
  inserted: number;
  restored: number;
}

// The only roles a bulk import may assign - matches the role names in
// '@/shared/constants/role'.
export enum ContactImportRoleEnum {
  CANDIDATE = 'candidate',
  EMPLOYER = 'employer',
}
