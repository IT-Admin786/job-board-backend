import { IsEnum } from 'class-validator';

import { BooleanQueryField, StringField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { BooleanStatusEnum, NotificationEnum } from '@/shared/types';

// search (inherited) matches the title or body.
export class FindNotificationDto extends BaseFilterRequestDto {
  @BooleanQueryField({
    description: 'true for read, false for unread; defaults to all',
    example: BooleanStatusEnum.FALSE,
    optional: true,
  })
  read?: BooleanStatusEnum;

  @StringField({
    description: 'notification type',
    optional: true,
    example: NotificationEnum.JOB_APPLICATION_RECEIVED,
    enum: NotificationEnum,
  })
  @IsEnum(NotificationEnum)
  type?: NotificationEnum;
}
