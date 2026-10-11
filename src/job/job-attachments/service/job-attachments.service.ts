import { Injectable, NotFoundException } from '@nestjs/common';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobAttachmentRepository } from '@/job/job-attachments/repository';
import { CreateJobAttachmentInput } from '@/job/job-attachments/types';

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

  async findOneById(jobAttachmentId: string) {
    const jobAttachment =
      await this.jobAttachmentRepository.findOneById(jobAttachmentId);
    if (!jobAttachment) {
      throw new NotFoundException('Job attachment not found');
    }

    return jobAttachment;
  }

  async softDelete(jobAttachmentId: string) {
    const jobAttachment = await this.findOneById(jobAttachmentId);

    return await this.jobAttachmentRepository.softDelete(jobAttachment);
  }
}
