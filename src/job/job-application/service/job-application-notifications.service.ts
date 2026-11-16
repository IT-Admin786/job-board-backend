import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationConfirmationNotification,
  JobApplicationReceivedNotification,
  JobApplicationStatusChangedNotification,
} from '@/job/job-application/notifications';
import type { JobApplicationNotificationInput } from '@/job/job-application/types';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { NotificationService } from '@/shared/modules/notification/notification.service';
import type { NotificationRecipient } from '@/shared/types';

// Sends the job application notifications. Never throws - a failed
// notification is logged and must not fail the application itself.
@Injectable()
export class JobApplicationNotificationsService {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly contactsService: ContactsService,
    private readonly staffsService: StaffsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(JobApplicationNotificationsService.name);
  }

  // Expects the application loaded with its job (e.g. repository findById).
  async notifySubmitted(jobApplication: JobApplicationEntity): Promise<void> {
    try {
      const input = this.toInput(jobApplication);

      const managers = await this.findManagerRecipients(jobApplication.job);

      if (managers.length > 0) {
        await this.notificationService.send(
          managers,
          new JobApplicationReceivedNotification(input),
        );
      }

      await this.notificationService.send(
        this.toCandidateRecipient(jobApplication),
        new JobApplicationConfirmationNotification(input),
      );
    } catch (error) {
      this.logFailure('submitted', jobApplication, error);
    }
  }

  // Expects the application loaded with its job, as it was before the update.
  async notifyStatusChanged(
    jobApplication: JobApplicationEntity,
    status: JobApplicationStatusEnum,
  ): Promise<void> {
    if (
      jobApplication.status === status ||
      !this.isCandidateNotifiedStatus(status)
    ) {
      return;
    }

    try {
      await this.notificationService.send(
        this.toCandidateRecipient(jobApplication),
        new JobApplicationStatusChangedNotification({
          ...this.toInput(jobApplication),
          status,
        }),
      );
    } catch (error) {
      this.logFailure('status_changed', jobApplication, error);
    }
  }

  // ====== Helper functions ======

  private isCandidateNotifiedStatus(status: JobApplicationStatusEnum) {
    switch (status) {
      case JobApplicationStatusEnum.SHORTLISTED:
      case JobApplicationStatusEnum.HIRED:
      case JobApplicationStatusEnum.REJECTED:
        return true;
      default:
        return false;
    }
  }

  // The job's managers: the contact (jobs.manager_id) and the staff member
  // (jobs.staff_manager_id). A manager that isn't set, or whose account is
  // deleted or deactivated, is left out.
  private async findManagerRecipients(
    job: JobEntity,
  ): Promise<NotificationRecipient[]> {
    const recipients: NotificationRecipient[] = [];

    const contactManager = await this.findContactManagerRecipient(
      job.managerId,
    );

    if (contactManager) {
      recipients.push(contactManager);
    }

    const staffManager = await this.findStaffManagerRecipient(
      job.staffManagerId,
    );

    if (staffManager) {
      recipients.push(staffManager);
    }

    return recipients;
  }

  private async findContactManagerRecipient(
    managerId: string | null,
  ): Promise<NotificationRecipient | null> {
    if (!managerId) {
      return null;
    }

    const manager =
      await this.contactsService.findActiveWithPrimaryEmail(managerId);

    if (!manager) {
      return null;
    }

    return {
      contactId: manager.contactId,
      email: manager.emails?.[0]?.email,
      name: this.fullName(manager.firstName, manager.lastName),
    };
  }

  private async findStaffManagerRecipient(
    staffManagerId: string | null,
  ): Promise<NotificationRecipient | null> {
    if (!staffManagerId) {
      return null;
    }

    const staff = await this.staffsService.findOneActiveById(staffManagerId);

    if (!staff) {
      return null;
    }

    return {
      staffId: staff.staffId,
      email: staff.email,
      name: this.fullName(staff.firstName, staff.lastName),
    };
  }

  // A guest candidate has no contactId, so only gets the email.
  private toCandidateRecipient(
    jobApplication: JobApplicationEntity,
  ): NotificationRecipient {
    return {
      contactId: jobApplication.contactId ?? undefined,
      email: jobApplication.email ?? undefined,
      name: this.candidateName(jobApplication),
    };
  }

  private toInput(
    jobApplication: JobApplicationEntity,
  ): JobApplicationNotificationInput {
    return {
      jobApplicationId: jobApplication.jobApplicationId,
      jobId: jobApplication.jobId,
      jobTitle: jobApplication.job.title,
      candidateName: this.candidateName(jobApplication),
    };
  }

  private candidateName(jobApplication: JobApplicationEntity) {
    return (
      this.fullName(jobApplication.firstName, jobApplication.lastName) ??
      jobApplication.email ??
      'A candidate'
    );
  }

  private fullName(firstName: string | null, lastName: string | null) {
    return [firstName, lastName].filter(Boolean).join(' ') || undefined;
  }

  private logFailure(
    event: string,
    jobApplication: JobApplicationEntity,
    error: unknown,
  ) {
    this.logger.error({
      event: `job_application_${event}_notification_failed`,
      jobApplicationId: jobApplication.jobApplicationId,
      reason: error instanceof Error ? error.message : String(error),
    });
  }
}
