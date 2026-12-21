import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository, type SelectQueryBuilder } from 'typeorm';

import { FindNotificationDto } from '@/common/notifications/dto';
import { NotificationEntity } from '@/common/notifications/entity';
import {
  NotificationCounts,
  NotificationCreate,
  NotificationOwner,
  NotificationUnreadCount,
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

    if (dto.type !== undefined) {
      queryBuilder.andWhere('notification.type = :type', { type: dto.type });
    }

    if (dto.search !== undefined && dto.search !== '') {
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

  // The unread count with the database time of its snapshot as its version.
  // Postgres takes a statement's snapshot as the statement starts, so a
  // count with a higher version has seen every change one with a lower
  // version saw, whichever app process read it.
  async countUnreadVersioned(
    owner: NotificationOwner,
  ): Promise<NotificationUnreadCount> {
    const raw = await this.ownedBy(owner)
      .select('COUNT(*)', 'count')
      .addSelect(
        '(EXTRACT(EPOCH FROM statement_timestamp()) * 1000000)::bigint',
        'version',
      )
      .andWhere('notification.readAt IS NULL')
      .getRawOne<{ count: string; version: string }>();

    if (raw === undefined) {
      throw new Error('Unread count query returned no row');
    }

    return { count: Number(raw.count), version: Number(raw.version) };
  }

  // Both tab counts in one query; deleted notifications aren't counted.
  async countAll(owner: NotificationOwner): Promise<NotificationCounts> {
    const raw = await this.ownedBy(owner)
      .select('COUNT(*)', 'total')
      .addSelect(
        'COUNT(*) FILTER (WHERE "notification"."read_at" IS NULL)',
        'unread',
      )
      .getRawOne<{ total: string; unread: string }>();

    if (raw === undefined) {
      throw new Error('Notification count query returned no row');
    }

    return { total: Number(raw.total), unread: Number(raw.unread) };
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

  // deletedAt: IsNull() keeps the first deletion time of already deleted rows.
  async deleteAll(owner: NotificationOwner) {
    return this.repository.softDelete({
      ...this.ownerWhere(owner),
      deletedAt: IsNull(),
    });
  }

  async deleteRead(owner: NotificationOwner) {
    return this.repository.softDelete({
      ...this.ownerWhere(owner),
      readAt: Not(IsNull()),
      deletedAt: IsNull(),
    });
  }

  // ====== Helper functions ======

  private ownerWhere(owner: NotificationOwner) {
    return owner.contactId !== undefined
      ? { contactId: owner.contactId, audience: owner.audience }
      : { staffId: owner.staffId };
  }

  private ownedBy(
    owner: NotificationOwner,
  ): SelectQueryBuilder<NotificationEntity> {
    const queryBuilder = this.repository.createQueryBuilder('notification');

    return owner.contactId !== undefined
      ? queryBuilder
          .where('notification.contactId = :contactId', {
            contactId: owner.contactId,
          })
          .andWhere('notification.audience = :audience', {
            audience: owner.audience,
          })
      : queryBuilder.where('notification.staffId = :staffId', {
          staffId: owner.staffId,
        });
  }
}
