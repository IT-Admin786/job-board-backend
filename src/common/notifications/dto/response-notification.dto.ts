import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import {
  DateField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import {
  NotificationAudienceEnum,
  NotificationEnum,
  type NotificationData,
} from '@/shared/types';

export class NotificationResponseDto {
  @UuidField({})
  notificationId: string;

  @StringField({
    example: NotificationEnum.JOB_APPLICATION_RECEIVED,
    enum: NotificationEnum,
  })
  @IsEnum(NotificationEnum)
  type: NotificationEnum;

  @StringField({
    example: NotificationAudienceEnum.EMPLOYER,
    enum: NotificationAudienceEnum,
  })
  @IsEnum(NotificationAudienceEnum)
  audience: NotificationAudienceEnum;

  @StringField({ example: 'New application received' })
  title: string;

  @StringField({
    example: 'Jane Doe applied for Math Teacher.',
    nullable: true,
  })
  body: string | null;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    example: { jobApplicationId: '7c1f3c1e-6a4b-4a43-9a51-1d2f0c9b8e11' },
    description: 'ids the frontend needs to open the related record',
  })
  data: NotificationData | null;

  @DateField({ example: '2026-11-13T10:00:00.000Z', nullable: true })
  readAt: Date | null;

  @DateField({ example: '2026-11-13T09:00:00.000Z' })
  createdAt: Date;
}

export class NotificationUnreadCountResponseDto {
  @NumberField({ example: 3 })
  count: number;
}

export class NotificationCountsResponseDto {
  @NumberField({ example: 12 })
  total: number;

  @NumberField({ example: 3 })
  unread: number;
}
