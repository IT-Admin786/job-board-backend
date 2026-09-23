import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailEntity } from '@/auth/emails/entity';
import { EmailRepository } from '@/auth/emails/repository';
import { EmailsService } from '@/auth/emails/service';
import { createTestingModule } from '@/shared/modules';
import { EmailsAdminController } from './emails.admin.controller';

describe('EmailsAdminController', () => {
  let controller: EmailsAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailEntity],
      controllers: [EmailsAdminController],
      providers: [EmailsService, EmailRepository],
    });

    controller = module.get(EmailsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
