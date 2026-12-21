import {
  Controller,
  Delete,
  Get,
  Patch,
  Query,
  Sse,
  type MessageEvent,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Observable } from 'rxjs';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindNotificationDto,
  NotificationCountsResponseDto,
  NotificationResponseDto,
  NotificationUnreadCountResponseDto,
} from '@/common/notifications/dto';
import { NotificationsService } from '@/common/notifications/service';
import { NotificationOwner } from '@/common/notifications/types';
import {
  ApiPaginationResponse,
  ApiSseResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';
import { NotificationAudienceEnum } from '@/shared/types';

// Employer webportal inbox: the logged-in employer's notifications with the
// employer audience. A contact that was a candidate before keeps those
// notifications in the candidate inbox (/notifications).
@Controller('employer/notifications')
@ApiTags('Notifications Employer')
@EmployerAuth()
export class NotificationsEmployerController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Find my notifications, newest first' })
  @ApiPaginationResponse(NotificationResponseDto, 'Notifications retrieved')
  async findAll(
    @CurrentContact() user: ContactEntity,
    @Query() dto: FindNotificationDto,
  ): Promise<ApiPaginationResponseDto<NotificationResponseDto>> {
    const { data, total } = await this.notificationsService.findAll(
      this.owner(user),
      dto,
    );

    return {
      success: true,
      message: 'Notifications retrieved',
      data,
      total,
    };
  }

  // Server-Sent Events, for EventSource(url, { withCredentials: true }).
  // Events: notification.created (the notification), notification.unread_count
  // ({ count, version }, also sent first; keep the highest version) and
  // ping. The server ends the stream every
  // few minutes and the browser reconnects on its own; a reconnect refused
  // with 401 means the access token must be refreshed and the stream opened
  // again.
  @Sse('stream')
  @ApiOperation({
    summary:
      'Stream my new notifications and unread count live (Server-Sent Events)',
  })
  @ApiSseResponse(
    'Event stream: notification.created, notification.unread_count, ping',
  )
  stream(@CurrentContact() user: ContactEntity): Observable<MessageEvent> {
    return this.notificationsService.openStream(this.owner(user));
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Count my unread notifications' })
  @ApiSuccessResponse(
    NotificationUnreadCountResponseDto,
    'Unread notifications counted',
  )
  async countUnread(
    @CurrentContact() user: ContactEntity,
  ): Promise<ApiResponseDto<NotificationUnreadCountResponseDto>> {
    const count = await this.notificationsService.countUnread(this.owner(user));

    return {
      success: true,
      message: 'Unread notifications counted',
      data: { count },
    };
  }

  // For the inbox tabs (All, Unread), without loading the list.
  @Get('counts')
  @ApiOperation({ summary: 'Count all my notifications and the unread ones' })
  @ApiSuccessResponse(NotificationCountsResponseDto, 'Notifications counted')
  async countAll(
    @CurrentContact() user: ContactEntity,
  ): Promise<ApiResponseDto<NotificationCountsResponseDto>> {
    const counts = await this.notificationsService.countAll(this.owner(user));

    return {
      success: true,
      message: 'Notifications counted',
      data: counts,
    };
  }

  // Declared before ':notificationId/read' so "read-all" is not taken as an id.
  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all my notifications as read' })
  @ApiSuccessResponseNoData('All notifications marked as read')
  async markAllAsRead(
    @CurrentContact() user: ContactEntity,
  ): Promise<ApiResponseDto> {
    await this.notificationsService.markAllAsRead(this.owner(user));

    return {
      success: true,
      message: 'All notifications marked as read',
    };
  }

  @Patch(':notificationId/read')
  @ApiOperation({ summary: 'Mark one of my notifications as read' })
  @ApiSuccessResponse(NotificationResponseDto, 'Notification marked as read')
  async markAsRead(
    @CurrentContact() user: ContactEntity,
    @UuidParam('notificationId') notificationId: string,
  ): Promise<ApiResponseDto<NotificationResponseDto>> {
    const notification = await this.notificationsService.markAsRead(
      this.owner(user),
      notificationId,
    );

    return {
      success: true,
      message: 'Notification marked as read',
      data: notification,
    };
  }

  @Delete()
  @ApiOperation({ summary: 'Delete all my notifications' })
  @ApiSuccessResponseNoData('All notifications deleted')
  async removeAll(
    @CurrentContact() user: ContactEntity,
  ): Promise<ApiResponseDto> {
    await this.notificationsService.deleteAll(this.owner(user));

    return {
      success: true,
      message: 'All notifications deleted',
    };
  }

  // Declared before ':notificationId' so "read" is not taken as an id.
  @Delete('read')
  @ApiOperation({ summary: 'Delete my read notifications' })
  @ApiSuccessResponseNoData('Read notifications deleted')
  async removeRead(
    @CurrentContact() user: ContactEntity,
  ): Promise<ApiResponseDto> {
    await this.notificationsService.deleteRead(this.owner(user));

    return {
      success: true,
      message: 'Read notifications deleted',
    };
  }

  @Delete(':notificationId')
  @ApiOperation({ summary: 'Delete one of my notifications' })
  @ApiSuccessResponseNoData('Notification deleted')
  async remove(
    @CurrentContact() user: ContactEntity,
    @UuidParam('notificationId') notificationId: string,
  ): Promise<ApiResponseDto> {
    await this.notificationsService.delete(this.owner(user), notificationId);

    return {
      success: true,
      message: 'Notification deleted',
    };
  }

  // helper functions

  private owner(user: ContactEntity): NotificationOwner {
    return {
      contactId: user.contactId,
      audience: NotificationAudienceEnum.EMPLOYER,
    };
  }
}
