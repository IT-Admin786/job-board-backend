import type { MailCategoryEnum, MailTemplateVariables } from './email';

// Where a notification is delivered. Every value needs a channel class in
// NotificationModule's channel map - TypeScript enforces it.
export enum NotificationChannelEnum {
  DATABASE = 'database',
  MAIL = 'mail',
}

// What happened. The single notification enum for every module: stored on
// common.notifications.type (so the frontend can pick an icon/link per type)
// and also used as the name of the common.email_templates row a
// notification's email is rendered from.
export enum NotificationEnum {
  // To the job's managers (jobs.manager_id and jobs.staff_manager_id) when a
  // candidate applies.
  JOB_APPLICATION_RECEIVED = 'job_application_received',
  // To the candidate when their application is submitted.
  JOB_APPLICATION_CONFIRMATION = 'job_application_confirmation',
  // To the candidate when the application is shortlisted, hired or rejected.
  JOB_APPLICATION_STATUS_CHANGED = 'job_application_status_changed',
  // To a contact, with the link that verifies one of their emails.
  CONTACT_EMAIL_VERIFICATION = 'contact_email_verification',
  // To a contact or employer, with the one-time code that logs them in.
  LOGIN_OTP = 'login_otp',
  // To a contact, with the link that resets their password.
  CONTACT_PASSWORD_RESET = 'contact_password_reset',
  // To the email a contact or employer is adding to their profile,
  // with the one-time code that verifies it.
  CONTACT_INFO_OTP = 'contact_info_otp',
  // To the previous primary email of a contact or employer, when it changed.
  CONTACT_EMAIL_CHANGED = 'contact_email_changed',
}

// Which inbox an in-app notification belongs to. A contact can be a
// candidate and later an employer, so their notifications are split by the
// audience they were sent to, not by the account.
export enum NotificationAudienceEnum {
  // The candidate webportal (/notifications).
  CANDIDATE = 'candidate',
  // The employer webportal (/employer/notifications).
  EMPLOYER = 'employer',
  // The admin panel (/admin/notifications); every staff notification.
  STAFF = 'staff',
}

// The audiences a contact's notification can have.
export type ContactNotificationAudience =
  NotificationAudienceEnum.CANDIDATE | NotificationAudienceEnum.EMPLOYER;

// Event names on the live notification stream (GET /notifications/stream).
export enum NotificationStreamEventEnum {
  // A new notification was saved to the inbox; data is the notification.
  CREATED = 'notification.created',
  // The unread count changed (or the stream just opened); data is { count }.
  UNREAD_COUNT = 'notification.unread_count',
  // Keeps an idle stream open; carries no data, so the browser ignores it.
  PING = 'ping',
}

// Who a notification goes to. The database channel needs contactId or
// staffId (an account to show it to), the mail channel needs email - a
// recipient without them is skipped by that channel.
// audience picks the contact's inbox, so the database channel needs it with
// contactId; a staff member's notification always goes to the staff inbox.
export type NotificationRecipient = {
  contactId?: string;
  audience?: ContactNotificationAudience;
  staffId?: string;
  email?: string;
  name?: string;
};

// Plain JSON only - it is stored in Redis and in the data jsonb column.
export type NotificationData = Record<string, string | number | boolean | null>;

export type DatabaseNotificationMessage = {
  title: string;
  body?: string;
  data?: NotificationData;
};

export type MailNotificationMessage = {
  category: MailCategoryEnum;
  // Unique name of an active row in common.email_templates.
  template: string;
  variables?: MailTemplateVariables;
};

// Messages per channel, rendered before the job is queued.
export type NotificationMessageMap = {
  [NotificationChannelEnum.DATABASE]: DatabaseNotificationMessage;
  [NotificationChannelEnum.MAIL]: MailNotificationMessage;
};

// Payload of one queued job: one recipient on one channel.
export type NotificationJobData<
  TChannel extends NotificationChannelEnum = NotificationChannelEnum,
> = {
  type: NotificationEnum;
  channel: TChannel;
  recipient: NotificationRecipient;
  message: NotificationMessageMap[TChannel];
};

export interface NotificationChannel<
  TChannel extends NotificationChannelEnum = NotificationChannelEnum,
> {
  // Throws to let the queue retry. Throw UnrecoverableError (bullmq) for a
  // failure that a retry can't fix.
  send(job: NotificationJobData<TChannel>): Promise<void>;
}

// The channel instances the processor dispatches to, one per channel.
export type NotificationChannels = Record<
  NotificationChannelEnum,
  NotificationChannel
>;
