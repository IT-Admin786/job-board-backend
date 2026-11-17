import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';

import { EmailService } from '@/shared/modules/email';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  NotificationJobData,
} from '@/shared/types';
import { MailChannel } from './mail.channel';

describe('MailChannel', () => {
  let channel: MailChannel;
  let emailService: DeepMocked<EmailService>;

  const job: NotificationJobData<NotificationChannelEnum.MAIL> = {
    type: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
    channel: NotificationChannelEnum.MAIL,
    recipient: {
      contactId: 'contact-1',
      email: 'ann@example.com',
      name: 'Ann',
    },
    message: {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: 'job_application_confirmation',
      variables: { candidateName: 'Ann', jobTitle: 'Math Teacher' },
    },
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        MailChannel,
        { provide: EmailService, useValue: createMock<EmailService>() },
      ],
    }).compile();

    channel = module.get(MailChannel);
    emailService = module.get(EmailService);
  });

  it('sends the template to the recipient', async () => {
    emailService.sendTemplate.mockResolvedValue({ messageId: 'message-1' });

    await channel.send(job);

    expect(emailService.sendTemplate).toHaveBeenCalledWith({
      category: MailCategoryEnum.TRANSACTIONAL,
      template: 'job_application_confirmation',
      variables: { candidateName: 'Ann', jobTitle: 'Math Teacher' },
      to: [{ email: 'ann@example.com', name: 'Ann' }],
    });
  });

  it('fails without retrying when the recipient has no email', async () => {
    await expect(
      channel.send({ ...job, recipient: { contactId: 'contact-1' } }),
    ).rejects.toThrow(UnrecoverableError);
    expect(emailService.sendTemplate).not.toHaveBeenCalled();
  });

  it('fails without retrying when the template is missing', async () => {
    emailService.sendTemplate.mockRejectedValue(
      new NotFoundException(
        'Email template "job_application_confirmation" not found',
      ),
    );

    await expect(channel.send(job)).rejects.toThrow(UnrecoverableError);
  });

  it('fails without retrying when Do Not Disturb blocks the mail', async () => {
    emailService.sendTemplate.mockRejectedValue(
      new ForbiddenException('The recipient has Do Not Disturb turned on'),
    );

    await expect(channel.send(job)).rejects.toThrow(UnrecoverableError);
  });

  it('rethrows a provider failure so the queue retries it', async () => {
    emailService.sendTemplate.mockRejectedValue(
      new ServiceUnavailableException('Failed to send email'),
    );

    await expect(channel.send(job)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
