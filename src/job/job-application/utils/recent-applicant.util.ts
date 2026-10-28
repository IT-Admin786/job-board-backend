import { JobApplicationEntity } from '@/job/job-application/entity';
import { RecentApplicant } from '@/job/job-application/types';

function fullName(...parts: (string | null | undefined)[]): string | null {
  return parts.filter(Boolean).join(' ') || null;
}

export function toRecentApplicant(
  jobApplication: JobApplicationEntity,
): RecentApplicant {
  return {
    jobApplicationId: jobApplication.jobApplicationId,
    candidateName: fullName(
      jobApplication.firstName,
      jobApplication.middleName,
      jobApplication.lastName,
    ),
    jobId: jobApplication.jobId,
    job: jobApplication.job,
    applicationDate: jobApplication.appliedAt,
    currentStage: jobApplication.status,
  };
}
