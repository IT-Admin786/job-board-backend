import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  EMAIL_CHANGE_NOTICE_JOB_OPTIONS,
  EMAIL_CHANGE_NOTICE_QUEUE,
} from '@/shared/constants';
import { EmailChangeNoticeEntity } from './entity';
import { EmailChangeNoticeRepository } from './repository';
import { EmailChangeNoticesService } from './service';
import { EmailChangeNoticesProcessor } from './service/email-change-notices.processor';

// Requires QueueModule (Redis connection) and NotificationModule in the app.
@Module({
  imports: [
    TypeOrmModule.forFeature([EmailChangeNoticeEntity], 'postgres'),
    BullModule.registerQueue({
      name: EMAIL_CHANGE_NOTICE_QUEUE,
      defaultJobOptions: EMAIL_CHANGE_NOTICE_JOB_OPTIONS,
    }),
  ],
  providers: [
    EmailChangeNoticeRepository,
    EmailChangeNoticesService,
    EmailChangeNoticesProcessor,
  ],
  exports: [EmailChangeNoticesService],
})
export class EmailChangeNoticesModule {}
