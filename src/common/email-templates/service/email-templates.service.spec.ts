import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { EmailTemplateRepository } from '@/common/email-templates/repository';
import { createTestingModule } from '@/shared/modules';
import { EmailTemplatesService } from './email-templates.service';

describe('EmailTemplatesService', () => {
  let service: EmailTemplatesService;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailTemplateEntity, EmailTemplateVariableEntity],
      providers: [EmailTemplateRepository, EmailTemplatesService],
    });

    service = module.get(EmailTemplatesService);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
