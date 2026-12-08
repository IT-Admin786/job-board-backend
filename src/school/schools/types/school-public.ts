import { SchoolEntity } from '@/school/schools/entity';

export type SchoolWithOpenJobsCount = SchoolEntity & {
  openJobsCount: number;
};

export interface SchoolPublicSummary {
  totalSchools: number;
  totalOpenJobs: number;
}
