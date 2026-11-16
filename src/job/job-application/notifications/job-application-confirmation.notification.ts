import type { JobApplicationNotificationInput } from '@/job/job-application/types';
import { Notification } from '@/shared/modules/notification/notification';
import {
  MailCategoryEnum,
  NotificationChannelEnum,
  NotificationEnum,
  type DatabaseNotificationMessage,
  type MailNotificationMessage,
} from '@/shared/types';

// To the candidate when their application is submitted. A guest candidate
// (no contact account) only gets the email.
export class JobApplicationConfirmationNotification extends Notification {
  readonly type = NotificationEnum.JOB_APPLICATION_CONFIRMATION;

  constructor(private readonly application: JobApplicationNotificationInput) {
    super();
  }

  via(): NotificationChannelEnum[] {
    return [NotificationChannelEnum.DATABASE, NotificationChannelEnum.MAIL];
  }

  toDatabase(): DatabaseNotificationMessage {
    const { jobApplicationId, jobId, jobTitle } = this.application;

    return {
      title: 'Application submitted',
      body: `Your application for ${jobTitle} has been submitted.`,
      data: { jobApplicationId, jobId },
    };
  }

  toMail(): MailNotificationMessage {
    return {
      category: MailCategoryEnum.TRANSACTIONAL,
      template: NotificationEnum.JOB_APPLICATION_CONFIRMATION,
      variables: {
        candidateName: this.application.candidateName,
        jobTitle: this.application.jobTitle,
      },
    };
  }
}
