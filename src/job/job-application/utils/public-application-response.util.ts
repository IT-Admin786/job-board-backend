import {
  ApplicantAttachmentResponseDto,
  JobApplicationPublicResponse,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';

function toPublicAttachment(
  attachment: JobAttachmentEntity | null | undefined,
): ApplicantAttachmentResponseDto | null {
  if (attachment === null || attachment === undefined) {
    return null;
  }

  return {
    jobAttachmentId: attachment.jobAttachmentId,
    name: attachment.name,
    attachmentUrl: attachment.attachmentUrl,
    mimeType: attachment.mimeType,
    size: attachment.size,
  };
}

// Guests get only these fields back, never the whole entity.
export function toJobApplicationPublicResponse(
  application: JobApplicationEntity,
): JobApplicationPublicResponse {
  return {
    jobApplicationId: application.jobApplicationId,
    jobId: application.jobId,
    firstName: application.firstName,
    lastName: application.lastName,
    email: application.email,
    primaryMobile: application.primaryMobile,
    linkedinUrl: application.linkedinUrl,
    status: application.status,
    appliedAt: application.appliedAt,
    resume: toPublicAttachment(application.resume),
    coverLetter: toPublicAttachment(application.coverLetter),
  };
}
