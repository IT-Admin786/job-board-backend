import { ResumeParseStatusEnum } from '@/job/types';

export interface CreateJobAttachmentInput {
  jobApplicationId: string | null;
  name: string;
  attachmentUrl: string;
  mimeType: string;
  size: number;
  status: ResumeParseStatusEnum;
}

export interface UpdateJobAttachmentParseResultInput {
  status: ResumeParseStatusEnum;
  parsedAt: Date | null;
  parsedData: Record<string, unknown> | null;
  parseError: string | null;
  parseAttempts: number;
}
