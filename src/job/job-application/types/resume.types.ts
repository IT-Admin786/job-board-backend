import { NormalizedResumeData } from '@/job/job-application/schemas';
import { ResumeParseStatusEnum } from '@/job/types';

export interface ValidatedResumeFile {
  fileName: string;
}

// NormalizedEducationEntry/NormalizedWorkExperienceEntry/NormalizedResumeData
// now live in @/job/job-application/schemas (Zod schemas, with these as
// their inferred types) — see normalizeAffindaResumeData().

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
