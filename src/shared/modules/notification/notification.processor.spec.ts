import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import { Job, UnrecoverableError } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';

import { NOTIFICATION_CHANNELS } from '@/shared/constants';
import {
  MailCategoryEnum,
  NotificationChannel,
  NotificationChannelEnum,
  NotificationChannels,
  NotificationEnum,
  NotificationJobData,
} from '@/shared/types';
import { NotificationProcessor } from './notification.processor';

describe('NotificationProcessor', () => {
  let processor: NotificationProcessor;
  let databaseChannel: DeepMocked<NotificationChannel>;
  let mailChannel: DeepMocked<NotificationChannel>;

  const mailJobData: NotificationJobData = {
    type: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
    channel: NotificationChannelEnum.MAIL,
    recipient: { email: 'ann@example.com' },
    message: {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: 'job_application_confirmation',
    },
  };

  const mailJob = createMock<Job<NotificationJobData>>({
    id: 'job-1',
    data: mailJobData,
    attemptsMade: 0,
    opts: { attempts: 5 },
  });

  beforeEach(async () => {
    databaseChannel = createMock<NotificationChannel>();
    mailChannel = createMock<NotificationChannel>();

    const channels: NotificationChannels = {
      [NotificationChannelEnum.DATABASE]: databaseChannel,
      [NotificationChannelEnum.MAIL]: mailChannel,
    };

    const module = await Test.createTestingModule({
      providers: [
        NotificationProcessor,
        { provide: NOTIFICATION_CHANNELS, useValue: channels },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    processor = module.get(NotificationProcessor);
  });

  it('delivers the job through its channel only', async () => {
    mailChannel.send.mockResolvedValue();

    await processor.process(mailJob);

    expect(mailChannel.send).toHaveBeenCalledWith(mailJobData);
    expect(databaseChannel.send).not.toHaveBeenCalled();
  });

  it('rethrows a channel error so the queue retries the job', async () => {
    mailChannel.send.mockRejectedValue(new Error('Failed to send email'));

    await expect(processor.process(mailJob)).rejects.toThrow(
      'Failed to send email',
    );
  });

  it('rethrows UnrecoverableError so the queue fails the job right away', async () => {
    mailChannel.send.mockRejectedValue(
      new UnrecoverableError('Recipient has no email address'),
    );

    await expect(processor.process(mailJob)).rejects.toThrow(
      UnrecoverableError,
    );
  });
});
