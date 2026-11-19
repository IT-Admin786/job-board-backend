import { JobApplicationResponseDto } from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';

// Explicit allow-list: the public apply API must never echo sensitive
// columns (e.g. socialSecurityNumber) back, so fields are picked one by one
// instead of spreading the entity.
export function toJobApplicationResponseDto(
  application: JobApplicationEntity,
): JobApplicationResponseDto {
  return {
    jobApplicationId: application.jobApplicationId,
    jobId: application.jobId,
    contactId: application.contactId,
    firstName: application.firstName,
    middleName: application.middleName,
    lastName: application.lastName,
    primaryMobile: application.primaryMobile,
    resume: application.resume?.attachmentUrl ?? null,
    coverLetter: application.coverLetter?.attachmentUrl ?? null,
    linkedinUrl: application.linkedinUrl,
    status: application.status,
    appliedAt: application.appliedAt,
    reviewedAt: application.reviewedAt,
    remark: application.remark,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}
