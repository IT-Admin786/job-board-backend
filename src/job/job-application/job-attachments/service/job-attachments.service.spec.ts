import { TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
import { createTestingModule } from '@/shared/modules';
import { JobAttachmentsService } from './job-attachments.service';

describe('JobAttachmentsService', () => {
  let service: JobAttachmentsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module: TestingModule = await createTestingModule({
      entities: [JobAttachmentEntity],
      providers: [JobAttachmentRepository, JobAttachmentsService],
    });

    service = module.get<JobAttachmentsService>(JobAttachmentsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
