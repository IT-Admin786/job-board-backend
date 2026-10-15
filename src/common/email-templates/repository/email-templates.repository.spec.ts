import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { createTestingModule } from '@/shared/modules';
import { EmailTemplateRepository } from './email-templates.repository';

describe('EmailTemplateRepository Integration Test', () => {
  let service: EmailTemplateRepository;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailTemplateEntity, EmailTemplateVariableEntity],
      providers: [EmailTemplateRepository],
    });

    service = module.get(EmailTemplateRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
