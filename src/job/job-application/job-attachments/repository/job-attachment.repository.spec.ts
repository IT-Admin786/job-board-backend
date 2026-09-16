import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { createTestingModule } from '@/shared/modules';
import { JobAttachmentRepository } from './job-attachment.repository';

describe('JobAttachmentRepository', () => {
  let repository: JobAttachmentRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [JobAttachmentEntity],
      providers: [JobAttachmentRepository],
    });

    repository = module.get(JobAttachmentRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });
});
