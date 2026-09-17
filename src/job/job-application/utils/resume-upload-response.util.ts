import { ResumeUploadResponseDto } from '@/job/job-application/dto';
import { ResumeUploadResult } from '@/job/job-application/types';

export function toResumeUploadResponseDto(
  result: ResumeUploadResult,
): ResumeUploadResponseDto {
  return {
    applicationId: result.jobApplicationId,
    resume: {
      attachmentId: result.jobAttachmentId,
      filename: result.fileName,
      mimeType: result.mimeType,
      size: result.size,
      status: result.status,
      parsedAt: result.parsedAt,
    },
    candidate: result.candidate,
    contactId: result.contactId,
    contactSyncNote: result.contactSyncNote,
  };
}
