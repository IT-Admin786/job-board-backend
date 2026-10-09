import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { CreateJobAttachmentInput } from '@/job/job-attachments/types';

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

  async findByJobApplicationId(
    jobApplicationId: string,
  ): Promise<JobAttachmentEntity[]> {
    return this.repository.find({
      where: { jobApplicationId },
    });
  }

  async updateParseResult(
    jobAttachmentId: string,
    input: QueryDeepPartialEntity<JobAttachmentEntity>,
  ): Promise<void> {
    await this.repository.update({ jobAttachmentId }, input);
  }

  async findOneById(jobApplicationId: string) {
    return await this.repository.findOne({
      where: { jobAttachmentId: jobApplicationId },
    });
  }

  async softDelete(jobAttachment: JobAttachmentEntity) {
    return await this.repository.softDelete({
      jobAttachmentId: jobAttachment.jobAttachmentId,
    });
  }
}
