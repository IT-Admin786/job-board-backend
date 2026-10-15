import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { EmailTemplateRepository } from '@/common/email-templates/repository';
import { EmailTemplatesService } from '@/common/email-templates/service';
import { createTestingModule } from '@/shared/modules';
import { EmailTemplatesAdminController } from './email-templates-admin.controller';

describe('EmailTemplatesAdminController', () => {
  let controller: EmailTemplatesAdminController;
  let dataSource: DataSource;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [EmailTemplateEntity, EmailTemplateVariableEntity],
      controllers: [EmailTemplatesAdminController],
      providers: [EmailTemplatesService, EmailTemplateRepository],
    });

    controller = module.get(EmailTemplatesAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
