import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  NotificationsAdminController,
  NotificationsPublicController,
} from './controller';
import { NotificationEntity } from './entity';
import { NotificationRepository } from './repository';
import { NotificationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity], 'postgres')],
  controllers: [NotificationsAdminController, NotificationsPublicController],
  providers: [NotificationsService, NotificationRepository],
  exports: [NotificationsService],
})
export class NotificationsModule {}
