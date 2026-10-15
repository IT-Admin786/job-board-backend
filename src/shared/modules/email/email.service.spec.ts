import { Test } from '@nestjs/testing';

import { EmailTemplatesService } from '@/common/email-templates/service';
import { MAIL_PROVIDER } from '@/shared/constants';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let service: EmailService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: MAIL_PROVIDER, useValue: {} },
        { provide: EmailTemplatesService, useValue: {} },
      ],
    }).compile();

    service = module.get(EmailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
