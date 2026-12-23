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
  // The logged-in candidate the application belongs to; null for a guest.
  contactId: string | null;
}
