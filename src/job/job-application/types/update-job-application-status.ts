import { JobApplicationStatusEnum } from '@/job/types';

export interface JobApplicationStatusUpdate {
  status: JobApplicationStatusEnum;
  remark?: string;
  reviewedAt: Date;
}
