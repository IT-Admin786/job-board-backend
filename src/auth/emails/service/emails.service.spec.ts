import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailEntity } from '@/auth/emails/entity';
import { EmailRepository } from '@/auth/emails/repository';
import { createTestingModule } from '@/shared/modules';
import { EmailsService } from './emails.service';

describe('EmailsService', () => {
  let service: EmailsService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailEntity],
      providers: [EmailsService, EmailRepository],
    });

    service = module.get(EmailsService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
