import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, type SelectQueryBuilder } from 'typeorm';

import { FindNotificationDto } from '@/common/notifications/dto';
import { NotificationEntity } from '@/common/notifications/entity';
import {
  NotificationCreate,
  NotificationOwner,
} from '@/common/notifications/types';
import { BooleanStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(NotificationEntity, 'postgres')
    private readonly repository: Repository<NotificationEntity>,
  ) {}

  async findAll(owner: NotificationOwner, dto: FindNotificationDto) {
    const queryBuilder = this.ownedBy(owner)
      // BaseEntity hides createdAt by default; the inbox shows it.
      .addSelect('notification.createdAt')
      .orderBy('notification.createdAt', 'DESC');

    if (dto.read === BooleanStatusEnum.TRUE) {
      queryBuilder.andWhere('notification.readAt IS NOT NULL');
    } else if (dto.read === BooleanStatusEnum.FALSE) {
      queryBuilder.andWhere('notification.readAt IS NULL');
    }

    if (dto.type) {
      queryBuilder.andWhere('notification.type = :type', { type: dto.type });
    }

    if (dto.search) {
      queryBuilder.andWhere(
        '(notification.title ILIKE :search OR notification.body ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async countUnread(owner: NotificationOwner) {
    return this.repository.count({
      where: { ...this.ownerWhere(owner), readAt: IsNull() },
    });
  }

  async findById(owner: NotificationOwner, notificationId: string) {
    return this.ownedBy(owner)
      .addSelect('notification.createdAt')
      .andWhere('notification.notificationId = :notificationId', {
        notificationId,
      })
      .getOne();
  }

  async create(data: NotificationCreate) {
    return this.repository.save(this.repository.create(data));
  }

  async markAsRead(notification: NotificationEntity) {
    this.repository.merge(notification, { readAt: new Date() });
    return this.repository.save(notification);
  }

  async markAllAsRead(owner: NotificationOwner) {
    return this.repository.update(
      { ...this.ownerWhere(owner), readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  async delete(notificationId: string) {
    return this.repository.softDelete({ notificationId });
  }

  // ====== Helper functions ======

  private ownerWhere(owner: NotificationOwner) {
    return owner.contactId
      ? { contactId: owner.contactId }
      : { staffId: owner.staffId };
  }

  private ownedBy(
    owner: NotificationOwner,
  ): SelectQueryBuilder<NotificationEntity> {
    const queryBuilder = this.repository.createQueryBuilder('notification');

    return owner.contactId
      ? queryBuilder.where('notification.contactId = :contactId', {
          contactId: owner.contactId,
        })
      : queryBuilder.where('notification.staffId = :staffId', {
          staffId: owner.staffId,
        });
  }
}
