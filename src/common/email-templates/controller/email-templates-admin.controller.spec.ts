import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailTemplatesService } from '@/common/email-templates/service';
import { EmailTemplatesAdminController } from './email-templates-admin.controller';

describe('EmailTemplatesAdminController', () => {
  let controller: EmailTemplatesAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmailTemplatesAdminController],
      providers: [
        {
          provide: EmailTemplatesService,
          useValue: createMock<EmailTemplatesService>(),
        },
      ],
    }).compile();

    controller = module.get<EmailTemplatesAdminController>(
      EmailTemplatesAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
