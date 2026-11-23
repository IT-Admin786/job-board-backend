import { CreateJobAttachmentInput } from '@/job/job-attachments/types';
import { FileMetadata } from '@/shared/types';

// job_attachments predates FileMetadata and keeps its own column names
// (name / attachment_url / size) - this is the one place they're mapped.
export function toJobAttachmentFile(
  metadata: FileMetadata,
): Pick<
  CreateJobAttachmentInput,
  'name' | 'attachmentUrl' | 'mimeType' | 'size'
> {
  return {
    name: metadata.fileName,
    attachmentUrl: metadata.fileUrl,
    mimeType: metadata.mimeType,
    size: metadata.fileSize,
  };
}
