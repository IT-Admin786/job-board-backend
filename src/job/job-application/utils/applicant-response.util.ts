import { ApplicantResponseDto } from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';

// Postgres decimals come back as strings, so experience is converted here.
export function toApplicantResponseDto(
  jobApplication: JobApplicationEntity,
  designation: string | null,
): ApplicantResponseDto {
  return {
    jobApplicationId: jobApplication.jobApplicationId,
    contactId: jobApplication.contactId,
    firstName: jobApplication.firstName,
    middleName: jobApplication.middleName,
    lastName: jobApplication.lastName,
    designation,
    yearsOfExperience:
      jobApplication.yearsOfExperience === null
        ? null
        : Number(jobApplication.yearsOfExperience),
    status: jobApplication.status,
    appliedAt: jobApplication.appliedAt,
    city: jobApplication.city,
    state: jobApplication.state,
    country: jobApplication.country,
    job: {
      jobId: jobApplication.job.jobId,
      title: jobApplication.job.title,
    },
  };
}
