import { BullModule } from '@nestjs/bullmq';
import { Global, Module, Type } from '@nestjs/common';

import { NotificationsModule } from '@/common/notifications/notifications.module';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_JOB_OPTIONS,
} from '@/shared/constants';
import { QueueNameEnum } from '@/shared/constants/queue';
import {
  NotificationChannelEnum,
  type NotificationChannel,
  type NotificationChannels,
} from '@/shared/types';
import { DatabaseChannel, MailChannel } from './channels';
import { NotificationProcessor } from './notification.processor';
import { NotificationService } from './notification.service';

// Single source of truth for every channel. TypeScript enforces that every
// NotificationChannelEnum value has an entry here.
const notificationChannels: Record<
  NotificationChannelEnum,
  Type<NotificationChannel>
> = {
  [NotificationChannelEnum.DATABASE]: DatabaseChannel,
  [NotificationChannelEnum.MAIL]: MailChannel,
};

const channelKeys = Object.keys(
  notificationChannels,
) as NotificationChannelEnum[];

// Requires QueueModule (Redis connection) and EmailModule in the app.
@Global()
@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueNameEnum.NOTIFICATION_QUEUE,
      defaultJobOptions: NOTIFICATION_JOB_OPTIONS,
    }),
    NotificationsModule,
  ],
  providers: [
    ...Object.values(notificationChannels),
    {
      provide: NOTIFICATION_CHANNELS,
      inject: channelKeys.map((channel) => notificationChannels[channel]),
      useFactory: (...channels: NotificationChannel[]): NotificationChannels =>
        Object.fromEntries(
          channelKeys.map((channel, index) => [channel, channels[index]]),
        ) as NotificationChannels,
    },
    NotificationProcessor,
    NotificationService,
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
