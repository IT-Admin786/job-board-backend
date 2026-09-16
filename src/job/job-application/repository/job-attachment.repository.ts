import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { ResumeParseStatusEnum } from '@/job/types';

export interface CreateJobAttachmentInput {
  jobApplicationId: string | null;
  name: string;
  attachmentUrl: string;
  mimeType: string;
  size: number;
  status: ResumeParseStatusEnum;
}

export interface UpdateJobAttachmentParseResultInput {
  status: ResumeParseStatusEnum;
  parsedAt: Date | null;
  parsedData: Record<string, unknown> | null;
  parseError: string | null;
  parseAttempts: number;
}

@Injectable()
export class JobAttachmentRepository {
  constructor(
    @InjectRepository(JobAttachmentEntity, 'postgres')
    private readonly repository: Repository<JobAttachmentEntity>,
  ) {}

  async create(input: CreateJobAttachmentInput): Promise<JobAttachmentEntity> {
    const attachment = this.repository.create(input);
    return this.repository.save(attachment);
  }

  async findById(jobAttachmentId: string): Promise<JobAttachmentEntity | null> {
    return this.repository.findOne({ where: { jobAttachmentId } });
  }

  async updateParseResult(
    jobAttachmentId: string,
    input: UpdateJobAttachmentParseResultInput,
  ): Promise<void> {
    // TypeORM's DeepPartial can't express a plain jsonb object update on its
    // own — QueryDeepPartialEntity is the type TypeORM itself expects here.
    await this.repository.update(
      { jobAttachmentId },
      input as QueryDeepPartialEntity<JobAttachmentEntity>,
    );
  }
}
