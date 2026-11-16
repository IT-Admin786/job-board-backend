import { Injectable, NotFoundException } from '@nestjs/common';

import { FindNotificationDto } from '@/common/notifications/dto';
import { NotificationRepository } from '@/common/notifications/repository';
import {
  NotificationCreate,
  NotificationOwner,
} from '@/common/notifications/types';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async findAll(owner: NotificationOwner, dto: FindNotificationDto) {
    const [data, total] = await this.notificationRepository.findAll(owner, dto);
    return { data, total };
  }

  async countUnread(owner: NotificationOwner) {
    return this.notificationRepository.countUnread(owner);
  }

  // Scoped to the owner, so another account's notification is a 404.
  async findById(owner: NotificationOwner, notificationId: string) {
    const notification = await this.notificationRepository.findById(
      owner,
      notificationId,
    );

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  // Used by the database notification channel.
  async create(data: NotificationCreate) {
    return this.notificationRepository.create(data);
  }

  async markAsRead(owner: NotificationOwner, notificationId: string) {
    const notification = await this.findById(owner, notificationId);

    if (notification.readAt) {
      return notification;
    }

    return this.notificationRepository.markAsRead(notification);
  }

  async markAllAsRead(owner: NotificationOwner) {
    await this.notificationRepository.markAllAsRead(owner);
  }

  async delete(owner: NotificationOwner, notificationId: string) {
    await this.findById(owner, notificationId);
    return this.notificationRepository.delete(notificationId);
  }
}
