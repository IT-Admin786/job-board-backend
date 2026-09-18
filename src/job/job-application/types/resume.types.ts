import { ResumeParseStatusEnum } from '@/job/types';

export enum ResumeFileFormatEnum {
  PDF = 'pdf',
  DOC = 'doc',
  DOCX = 'docx',
  JPEG = 'jpeg',
  PNG = 'png',
  TXT = 'txt',
}

export enum ResumeFileExtensionEnum {
  PDF = '.pdf',
  DOC = '.doc',
  DOCX = '.docx',
  JPG = '.jpg',
  JPEG = '.jpeg',
  PNG = '.png',
  TXT = '.txt',
}

export enum ResumeFileMimeTypeEnum {
  PDF = 'application/pdf',
  DOC = 'application/msword',
  DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  JPEG = 'image/jpeg',
  PNG = 'image/png',
  TXT = 'text/plain',
}

export interface ValidatedResumeFile {
  format: ResumeFileFormatEnum;
  fileName: string;
}

// ResumeStorageService.save()'s result — a shared type since it's the shape
// ResumeService/JobAttachmentEntity.attachmentUrl depend on, not something
// owned by the storage service itself.
export interface StoredResumeFile {
  storageKey: string;
}

export interface NormalizedEducationEntry {
  organization: string | null;
  degree: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
}

export interface NormalizedWorkExperienceEntry {
  organization: string | null;
  jobTitle: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
}

/**
 * Our own domain shape for a parsed resume, produced by ResumeNormalizerService
 * from the raw Affinda response (see affinda.types.ts). Every field is an
 * explicit `null` when Affinda could not extract it — never `undefined`,
 * and never the literal strings "null"/"undefined".
 */
export interface NormalizedResumeData {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  alternatePhone: string | null;
  linkedinUrl: string | null;
  dob: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  yearsOfExperience: number | null;
  summary: string | null;
  currentEmployer: string | null;
  skills: string[];
  languages: string[];
  websites: string[];
  certifications: string[];
  education: NormalizedEducationEntry[];
  workExperience: NormalizedWorkExperienceEntry[];
}

export interface ResumeUploadResult {
  jobApplicationId: string;
  jobAttachmentId: string;
  fileName: string;
  mimeType: string;
  size: number;
  status: ResumeParseStatusEnum;
  parsedAt: Date | null;
  candidate: NormalizedResumeData | null;
  contactId: string | null;
  // Non-null only when a contact could not be linked, so this known
  // limitation (no passwordless contact-creation path exists yet — see
  // ResumeService.syncContact) is surfaced to the caller instead of only
  // living in a code comment.
  contactSyncNote: string | null;
}
