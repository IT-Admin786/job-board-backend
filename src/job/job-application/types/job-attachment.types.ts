import { ResumeParseStatusEnum } from '@/job/types';

export interface CreateJobAttachmentInput {
  jobApplicationId: string;
  name: string;
  attachmentUrl: string;
  mimeType: string;
  size: number;
  status: ResumeParseStatusEnum;
}
