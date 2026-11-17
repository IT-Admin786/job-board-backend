import type { JobApplicationStatusNotificationInput } from '@/job/job-application/types';
import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type DatabaseNotificationMessage,
  type MailNotificationMessage,
} from '@/shared/types';
import { capitalize } from '@/shared/utils';

// To the candidate when the application is shortlisted, hired or rejected.
export class JobApplicationStatusChangedNotification extends Notification {
  readonly type = NotificationEnum.JOB_APPLICATION_STATUS_CHANGED;

  constructor(
    private readonly application: JobApplicationStatusNotificationInput,
  ) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.DATABASE, NotificationChannelEnum.MAIL];
  }

  toDatabase(): DatabaseNotificationMessage {
    const { jobApplicationId, jobId, jobTitle, status } = this.application;

    return {
      title: 'Application status updated',
      body: `Your application for ${jobTitle} is now ${capitalize(status)}.`,
      data: { jobApplicationId, jobId, status },
    };
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.JOB_APPLICATION_STATUS_CHANGED,
      variables: {
        candidateName: this.application.candidateName,
        jobTitle: this.application.jobTitle,
        status: capitalize(this.application.status),
      },
    };
  }
}
