import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';

import { NotificationsService } from '@/common/notifications/service';
import {
  NotificationAudienceEnum,
  NotificationChannelEnum,
  NotificationEnum,
  NotificationJobData,
} from '@/shared/types';
import { DatabaseChannel } from './database.channel';

describe('DatabaseChannel', () => {
  let channel: DatabaseChannel;
  let notificationsService: DeepMocked<NotificationsService>;

  const message = {
    title: 'New application received',
    body: 'Ann applied for Math Teacher.',
    data: { jobApplicationId: 'application-1' },
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        DatabaseChannel,
        {
          provide: NotificationsService,
          useValue: createMock<NotificationsService>(),
        },
      ],
    }).compile();

    channel = module.get(DatabaseChannel);
    notificationsService = module.get(NotificationsService);
  });

  it("saves a contact's notification", async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: {
        contactId: 'contact-1',
        audience: NotificationAudienceEnum.EMPLOYER,
        email: 'ann@example.com',
      },
      message,
    };

    await channel.send(job);

    expect(notificationsService.create).toHaveBeenCalledWith({
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      contactId: 'contact-1',
      staffId: null,
      audience: NotificationAudienceEnum.EMPLOYER,
      title: 'New application received',
      body: 'Ann applied for Math Teacher.',
      data: { jobApplicationId: 'application-1' },
    });
  });

  it("saves a staff member's notification with empty body and data as null", async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: { staffId: 'staff-1' },
      message: { title: 'New application received' },
    };

    await channel.send(job);

    expect(notificationsService.create).toHaveBeenCalledWith({
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      contactId: null,
      staffId: 'staff-1',
      audience: NotificationAudienceEnum.STAFF,
      title: 'New application received',
      body: null,
      data: null,
    });
  });

  it("saves a staff member's notification to the staff inbox whatever audience the recipient has", async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: {
        staffId: 'staff-1',
        audience: NotificationAudienceEnum.EMPLOYER,
      },
      message: { title: 'New application received' },
    };

    await channel.send(job);

    expect(notificationsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        staffId: 'staff-1',
        audience: NotificationAudienceEnum.STAFF,
      }),
    );
  });

  it('fails without retrying when a contact recipient has no audience', async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: { contactId: 'contact-1' },
      message,
    };

    await expect(channel.send(job)).rejects.toThrow(UnrecoverableError);
    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('fails without retrying when the recipient has no account', async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: { email: 'guest@example.com' },
      message,
    };

    await expect(channel.send(job)).rejects.toThrow(UnrecoverableError);
    expect(notificationsService.create).not.toHaveBeenCalled();
  });

  it('fails without retrying when the recipient has both a contact and a staff id', async () => {
    const job: NotificationJobData<NotificationChannelEnum.DATABASE> = {
      type: NotificationEnum.JOB_APPLICATION_RECEIVED,
      channel: NotificationChannelEnum.DATABASE,
      recipient: { contactId: 'contact-1', staffId: 'staff-1' },
      message,
    };

    await expect(channel.send(job)).rejects.toThrow(UnrecoverableError);
    expect(notificationsService.create).not.toHaveBeenCalled();
  });
});
