import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailTemplateRepository } from '@/common/email-templates/repository';
import { EmailTemplatesService } from './email-templates.service';

describe('EmailTemplatesService', () => {
  let service: EmailTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailTemplatesService,
        {
          provide: EmailTemplateRepository,
          useValue: createMock<EmailTemplateRepository>(),
        },
      ],
    }).compile();

    service = module.get<EmailTemplatesService>(EmailTemplatesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
