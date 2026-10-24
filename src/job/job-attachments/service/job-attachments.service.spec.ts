import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobAttachmentRepository } from '@/job/job-attachments/repository';
import { JobAttachmentsService } from './job-attachments.service';

describe('JobAttachmentsService', () => {
  let service: JobAttachmentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobAttachmentsService,
        {
          provide: JobAttachmentRepository,
          useValue: createMock<JobAttachmentRepository>(),
        },
      ],
    }).compile();

    service = module.get<JobAttachmentsService>(JobAttachmentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
