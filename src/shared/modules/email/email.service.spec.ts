import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { EmailsService } from '@/auth/emails/service';
import { EmailTemplatesService } from '@/common/email-templates/service';
import { MAIL_PROVIDER } from '@/shared/constants';
import { MailCategoryEnum, MailProvider } from '@/shared/types';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let service: EmailService;
  let provider: DeepMocked<MailProvider>;
  let emailsService: DeepMocked<EmailsService>;

  const from = { email: 'noreply@example.com' };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        EmailService,
        { provide: MAIL_PROVIDER, useValue: createMock<MailProvider>() },
        { provide: EmailTemplatesService, useValue: {} },
        { provide: EmailsService, useValue: createMock<EmailsService>() },
      ],
    }).compile();

    service = module.get(EmailService);
    provider = module.get(MAIL_PROVIDER);
    emailsService = module.get(EmailsService);
    provider.send.mockResolvedValue({ messageId: 'message-1' });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Do Not Disturb', () => {
    it('sends transactional mail without checking Do Not Disturb', async () => {
      await service.send({
        category: MailCategoryEnum.TRANSACTIONAL,
        from,
        to: [{ email: 'ann@example.com' }],
        subject: 'Otp for verification',
        text: 'Otp for verification: 123456',
      });

      expect(emailsService.findDndEmails).not.toHaveBeenCalled();
      expect(provider.send).toHaveBeenCalledWith(
        expect.objectContaining({ to: [{ email: 'ann@example.com' }] }),
      );
    });

    it('drops outreach recipients who have Do Not Disturb on', async () => {
      emailsService.findDndEmails.mockResolvedValue(['bob@example.com']);

      await service.send({
        category: MailCategoryEnum.OUTREACH,
        from,
        to: [{ email: 'ann@example.com' }],
        cc: [{ email: 'Bob@Example.com' }],
        subject: 'Interview',
        text: 'Are you free on Monday?',
      });

      expect(emailsService.findDndEmails).toHaveBeenCalledWith([
        'ann@example.com',
        'Bob@Example.com',
      ]);
      expect(provider.send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: [{ email: 'ann@example.com' }],
          cc: [],
        }),
      );
    });

    it('refuses outreach mail when every "to" recipient has Do Not Disturb on', async () => {
      emailsService.findDndEmails.mockResolvedValue(['ann@example.com']);

      await expect(
        service.send({
          category: MailCategoryEnum.OUTREACH,
          from,
          to: [{ email: 'ann@example.com' }],
          subject: 'Interview',
          text: 'Are you free on Monday?',
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(provider.send).not.toHaveBeenCalled();
    });
  });
});
