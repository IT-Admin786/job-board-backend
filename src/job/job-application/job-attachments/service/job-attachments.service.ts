import { Injectable } from '@nestjs/common';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
import { CreateJobAttachmentInput } from '@/job/job-application/types';

// Thin service wrapper over JobAttachmentRepository — exists so ResumeService
// (and any future caller) depends only on services, never repositories
// directly, per the project's Controller -> Service -> Service/Repository
// dependency direction.
@Injectable()
export class JobAttachmentsService {
  constructor(
    private readonly jobAttachmentRepository: JobAttachmentRepository,
  ) {}

  create(input: CreateJobAttachmentInput): Promise<JobAttachmentEntity> {
    return this.jobAttachmentRepository.create(input);
  }

  updateParseResult(
    jobAttachmentId: string,
    input: QueryDeepPartialEntity<JobAttachmentEntity>,
  ): Promise<void> {
    return this.jobAttachmentRepository.updateParseResult(
      jobAttachmentId,
      input,
    );
  }
}
