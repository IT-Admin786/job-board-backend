import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobAttachmentRepository } from './job-attachment.repository';

describe('JobAttachmentRepository', () => {
  let repository: JobAttachmentRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobAttachmentRepository,
        {
          provide: getRepositoryToken(JobAttachmentEntity, 'postgres'),
          useValue: createMock<Repository<JobAttachmentEntity>>(),
        },
      ],
    }).compile();

    repository = module.get<JobAttachmentRepository>(JobAttachmentRepository);
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
