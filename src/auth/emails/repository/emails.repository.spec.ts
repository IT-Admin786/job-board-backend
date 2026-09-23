import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailEntity } from '@/auth/emails/entity';
import { createTestingModule } from '@/shared/modules';
import { EmailRepository } from './emails.repository';

describe('EmailRepository', () => {
  let service: EmailRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailEntity],
      providers: [EmailRepository],
    });

    service = module.get(EmailRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
