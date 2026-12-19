import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { Queue } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';

import { QueueNameEnum } from '@/shared/constants/queue';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  NotificationJobData,
  type DatabaseNotificationMessage,
  type MailNotificationMessage,
} from '@/shared/types';
import { Notification } from './notification';
import { NotificationService } from './notification.service';

class TestNotification extends Notification {
  readonly type = NotificationEnum.JOB_APPLICATION_RECEIVED;

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.DATABASE, NotificationChannelEnum.MAIL];
  }

  toDatabase(): DatabaseNotificationMessage {
    return { title: 'New application received', data: { jobId: 'job-1' } };
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: 'job_application_received',
      variables: { jobTitle: 'Math Teacher' },
    };
  }
}

// Lists the mail channel but has no toMail().
class MissingRendererNotification extends Notification {
  readonly type = NotificationEnum.JOB_APPLICATION_RECEIVED;

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.MAIL];
  }
}

describe('NotificationService', () => {
  let service: NotificationService;
  let queue: DeepMocked<Queue<NotificationJobData>>;

  const databaseMessage: DatabaseNotificationMessage = {
    title: 'New application received',
    data: { jobId: 'job-1' },
  };

  const mailMessage: MailNotificationMessage = {
    category: MailCategoryEnum.TRANSACTIONAL,
    template: 'job_application_received',
    variables: { jobTitle: 'Math Teacher' },
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: getQueueToken(QueueNameEnum.NOTIFICATION_QUEUE),
          useValue: createMock<Queue<NotificationJobData>>(),
        },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    service = module.get(NotificationService);
    queue = module.get(getQueueToken(QueueNameEnum.NOTIFICATION_QUEUE));
    queue.addBulk.mockResolvedValue([]);
  });

  it('queues one job per channel for a recipient with an account and email', async () => {
    const recipient = {
      contactId: 'contact-1',
      email: 'ann@example.com',
      name: 'Ann',
    };

    await service.send(recipient, new TestNotification());

    expect(queue.addBulk).toHaveBeenCalledWith([
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.DATABASE,
          recipient,
          message: databaseMessage,
        },
      },
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.MAIL,
          recipient,
          message: mailMessage,
        },
      },
    ]);
  });

  it('queues jobs for every recipient', async () => {
    const ann = { contactId: 'contact-1', email: 'ann@example.com' };
    const bob = { staffId: 'staff-1', email: 'bob@example.com' };

    await service.send([ann, bob], new TestNotification());

    expect(queue.addBulk).toHaveBeenCalledWith([
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.DATABASE,
          recipient: ann,
          message: databaseMessage,
        },
      },
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.MAIL,
          recipient: ann,
          message: mailMessage,
        },
      },
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.DATABASE,
          recipient: bob,
          message: databaseMessage,
        },
      },
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.MAIL,
          recipient: bob,
          message: mailMessage,
        },
      },
    ]);
  });

  it('skips the database channel for a guest without an account', async () => {
    const guest = { email: 'guest@example.com' };

    await service.send(guest, new TestNotification());

    expect(queue.addBulk).toHaveBeenCalledWith([
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.MAIL,
          recipient: guest,
          message: mailMessage,
        },
      },
    ]);
  });

  it('skips the mail channel for a recipient without an email', async () => {
    const recipient = { contactId: 'contact-1' };

    await service.send(recipient, new TestNotification());

    expect(queue.addBulk).toHaveBeenCalledWith([
      {
        name: NotificationEnum.JOB_APPLICATION_RECEIVED,
        data: {
          type: NotificationEnum.JOB_APPLICATION_RECEIVED,
          channel: NotificationChannelEnum.DATABASE,
          recipient,
          message: databaseMessage,
        },
      },
    ]);
  });

  it('queues nothing when there are no recipients', async () => {
    await service.send([], new TestNotification());

    expect(queue.addBulk).not.toHaveBeenCalled();
  });

  it('does not throw when the queue is unavailable', async () => {
    queue.addBulk.mockRejectedValue(new Error('Redis is down'));

    await expect(
      service.send({ contactId: 'contact-1' }, new TestNotification()),
    ).resolves.toBeUndefined();
  });

  it('does not throw or queue when a listed channel has no renderer', async () => {
    await expect(
      service.send(
        { email: 'ann@example.com' },
        new MissingRendererNotification(),
      ),
    ).resolves.toBeUndefined();
    expect(queue.addBulk).not.toHaveBeenCalled();
  });
});
