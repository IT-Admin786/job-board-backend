import type { JobApplicationNotificationInput } from '@/job/job-application/types';
import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type DatabaseNotificationMessage,
  type MailNotificationMessage,
} from '@/shared/types';

// To the job's managers (jobs.manager_id and jobs.staff_manager_id) when a
// candidate applies.
export class JobApplicationReceivedNotification extends Notification {
  readonly type = NotificationEnum.JOB_APPLICATION_RECEIVED;

  constructor(private readonly application: JobApplicationNotificationInput) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.DATABASE, NotificationChannelEnum.MAIL];
  }

  toDatabase(): DatabaseNotificationMessage {
    const { jobApplicationId, jobId, jobTitle, candidateName } =
      this.application;

    return {
      title: 'New application received',
      body: `${candidateName} applied for ${jobTitle}.`,
      data: { jobApplicationId, jobId },
    };
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.JOB_APPLICATION_RECEIVED,
      variables: {
        candidateName: this.application.candidateName,
        jobTitle: this.application.jobTitle,
      },
    };
  }
}
