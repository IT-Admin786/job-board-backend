import { createMock, DeepMocked } from '@golevelup/ts-jest';
import { Test } from '@nestjs/testing';
import { PinoLogger } from 'nestjs-pino';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { EmailEntity } from '@/auth/emails/entity';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  JobApplicationConfirmationNotification,
  JobApplicationReceivedNotification,
  JobApplicationStatusChangedNotification,
} from '@/job/job-application/notifications';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { NotificationService } from '@/shared/modules/notification/notification.service';
import { MailCategoryEnum, NotificationAudienceEnum } from '@/shared/types';
import { JobApplicationNotificationsService } from './job-application-notifications.service';

const JOB_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const MANAGER_ID = 'b7e2c1d4-5f6a-4b3c-8d9e-0a1b2c3d4e5f';
const STAFF_MANAGER_ID = 'c8f3d2e5-6a7b-4c4d-9e0f-1b2c3d4e5f6a';

describe('JobApplicationNotificationsService', () => {
  let service: JobApplicationNotificationsService;
  let notificationService: DeepMocked<NotificationService>;
  let contactsService: DeepMocked<ContactsService>;
  let staffsService: DeepMocked<StaffsService>;

  const job: JobEntity = {
    ...createMock<JobEntity>(),
    jobId: JOB_ID,
    title: 'Math Teacher',
    managerId: MANAGER_ID,
    staffManagerId: null,
  };

  const createJobApplication = (
    overrides: Partial<JobApplicationEntity> = {},
  ): JobApplicationEntity => ({
    ...createMock<JobApplicationEntity>(),
    jobApplicationId: JOB_APPLICATION_ID,
    jobId: JOB_ID,
    contactId: 'candidate-1',
    firstName: 'Ann',
    lastName: 'Lee',
    email: 'ann@example.com',
    status: JobApplicationStatusEnum.APPLIED,
    job,
    ...overrides,
  });

  const manager: ContactEntity = {
    ...createMock<ContactEntity>(),
    contactId: MANAGER_ID,
    firstName: 'Bob',
    lastName: 'Ray',
    emails: [{ ...createMock<EmailEntity>(), email: 'bob@school.edu' }],
  };

  const managerWithoutEmail: ContactEntity = {
    ...createMock<ContactEntity>(),
    contactId: MANAGER_ID,
    firstName: 'Cara',
    lastName: null,
    emails: [],
  };

  const staffManager: StaffEntity = {
    ...createMock<StaffEntity>(),
    staffId: STAFF_MANAGER_ID,
    firstName: 'Dan',
    lastName: 'Fox',
    email: 'dan@jobboard.com',
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        JobApplicationNotificationsService,
        {
          provide: NotificationService,
          useValue: createMock<NotificationService>(),
        },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        { provide: StaffsService, useValue: createMock<StaffsService>() },
        { provide: PinoLogger, useValue: createMock<PinoLogger>() },
      ],
    }).compile();

    service = module.get(JobApplicationNotificationsService);
    notificationService = module.get(NotificationService);
    contactsService = module.get(ContactsService);
    staffsService = module.get(StaffsService);
    notificationService.send.mockResolvedValue(true);
  });

  describe('notifySubmitted', () => {
    it("notifies the job's manager and confirms to the candidate", async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(manager);

      await service.notifySubmitted(createJobApplication());

      expect(contactsService.findActiveWithPrimaryEmail).toHaveBeenCalledWith(
        MANAGER_ID,
      );
      expect(notificationService.send).toHaveBeenCalledTimes(2);
      expect(staffsService.findOneActiveById).not.toHaveBeenCalled();
      expect(notificationService.send).toHaveBeenNthCalledWith(
        1,
        [
          {
            contactId: MANAGER_ID,
            audience: NotificationAudienceEnum.EMPLOYER,
            email: 'bob@school.edu',
            name: 'Bob Ray',
          },
        ],
        expect.any(JobApplicationReceivedNotification),
      );
      expect(notificationService.send).toHaveBeenNthCalledWith(
        2,
        {
          contactId: 'candidate-1',
          audience: NotificationAudienceEnum.CANDIDATE,
          email: 'ann@example.com',
          name: 'Ann Lee',
        },
        expect.any(JobApplicationConfirmationNotification),
      );
    });

    it('renders the application into the manager notification', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(manager);

      await service.notifySubmitted(createJobApplication());

      const notification = notificationService.send.mock
        .calls[0][1] as JobApplicationReceivedNotification;

      expect(notification.toDatabase()).toEqual({
        title: 'New application received',
        body: 'Ann Lee applied for Math Teacher.',
        data: { jobApplicationId: JOB_APPLICATION_ID, jobId: JOB_ID },
      });
    });

    it('sends the manager an in-app notification only when they have no email', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(
        managerWithoutEmail,
      );

      await service.notifySubmitted(createJobApplication());

      expect(notificationService.send).toHaveBeenNthCalledWith(
        1,
        [
          {
            contactId: MANAGER_ID,
            audience: NotificationAudienceEnum.EMPLOYER,
            email: undefined,
            name: 'Cara',
          },
        ],
        expect.any(JobApplicationReceivedNotification),
      );
    });

    it("notifies the job's staff manager", async () => {
      staffsService.findOneActiveById.mockResolvedValue(staffManager);

      await service.notifySubmitted(
        createJobApplication({
          job: { ...job, managerId: null, staffManagerId: STAFF_MANAGER_ID },
        }),
      );

      expect(staffsService.findOneActiveById).toHaveBeenCalledWith(
        STAFF_MANAGER_ID,
      );
      expect(notificationService.send).toHaveBeenNthCalledWith(
        1,
        [
          {
            staffId: STAFF_MANAGER_ID,
            email: 'dan@jobboard.com',
            name: 'Dan Fox',
          },
        ],
        expect.any(JobApplicationReceivedNotification),
      );
    });

    it('notifies both managers when the job has a contact and a staff manager', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(manager);
      staffsService.findOneActiveById.mockResolvedValue(staffManager);

      await service.notifySubmitted(
        createJobApplication({
          job: { ...job, staffManagerId: STAFF_MANAGER_ID },
        }),
      );

      expect(notificationService.send).toHaveBeenNthCalledWith(
        1,
        [
          {
            contactId: MANAGER_ID,
            audience: NotificationAudienceEnum.EMPLOYER,
            email: 'bob@school.edu',
            name: 'Bob Ray',
          },
          {
            staffId: STAFF_MANAGER_ID,
            email: 'dan@jobboard.com',
            name: 'Dan Fox',
          },
        ],
        expect.any(JobApplicationReceivedNotification),
      );
    });

    it('leaves out a deactivated staff manager', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(manager);
      staffsService.findOneActiveById.mockResolvedValue(null);

      await service.notifySubmitted(
        createJobApplication({
          job: { ...job, staffManagerId: STAFF_MANAGER_ID },
        }),
      );

      expect(notificationService.send).toHaveBeenNthCalledWith(
        1,
        [
          {
            contactId: MANAGER_ID,
            audience: NotificationAudienceEnum.EMPLOYER,
            email: 'bob@school.edu',
            name: 'Bob Ray',
          },
        ],
        expect.any(JobApplicationReceivedNotification),
      );
    });

    it('only emails a guest candidate without a contact account', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(manager);

      await service.notifySubmitted(createJobApplication({ contactId: null }));

      expect(notificationService.send).toHaveBeenNthCalledWith(
        2,
        {
          contactId: undefined,
          audience: NotificationAudienceEnum.CANDIDATE,
          email: 'ann@example.com',
          name: 'Ann Lee',
        },
        expect.any(JobApplicationConfirmationNotification),
      );
    });

    it('only confirms to the candidate for a job without managers', async () => {
      await service.notifySubmitted(
        createJobApplication({ job: { ...job, managerId: null } }),
      );

      expect(contactsService.findActiveWithPrimaryEmail).not.toHaveBeenCalled();
      expect(staffsService.findOneActiveById).not.toHaveBeenCalled();
      expect(notificationService.send).toHaveBeenCalledTimes(1);
      expect(notificationService.send).toHaveBeenCalledWith(
        {
          contactId: 'candidate-1',
          audience: NotificationAudienceEnum.CANDIDATE,
          email: 'ann@example.com',
          name: 'Ann Lee',
        },
        expect.any(JobApplicationConfirmationNotification),
      );
    });

    it('only confirms to the candidate when the manager is deactivated', async () => {
      contactsService.findActiveWithPrimaryEmail.mockResolvedValue(null);

      await service.notifySubmitted(createJobApplication());

      expect(notificationService.send).toHaveBeenCalledTimes(1);
      expect(notificationService.send).toHaveBeenCalledWith(
        {
          contactId: 'candidate-1',
          audience: NotificationAudienceEnum.CANDIDATE,
          email: 'ann@example.com',
          name: 'Ann Lee',
        },
        expect.any(JobApplicationConfirmationNotification),
      );
    });

    it('does not throw when the manager lookup fails', async () => {
      contactsService.findActiveWithPrimaryEmail.mockRejectedValue(
        new Error('Database is down'),
      );

      await expect(
        service.notifySubmitted(createJobApplication()),
      ).resolves.toBeUndefined();
    });
  });

  describe('notifyStatusChanged', () => {
    it('notifies the candidate when the application is rejected', async () => {
      await service.notifyStatusChanged(
        createJobApplication(),
        JobApplicationStatusEnum.REJECTED,
      );

      expect(notificationService.send).toHaveBeenCalledWith(
        {
          contactId: 'candidate-1',
          audience: NotificationAudienceEnum.CANDIDATE,
          email: 'ann@example.com',
          name: 'Ann Lee',
        },
        expect.any(JobApplicationStatusChangedNotification),
      );

      const notification = notificationService.send.mock
        .calls[0][1] as JobApplicationStatusChangedNotification;

      expect(notification.toMail()).toEqual({
        category: MailCategoryEnum.TRANSACTIONAL,
        template: 'job_application_status_changed',
        variables: {
          candidateName: 'Ann Lee',
          jobTitle: 'Math Teacher',
          status: 'Rejected',
        },
      });
    });

    it('notifies the candidate when the application is shortlisted', async () => {
      await service.notifyStatusChanged(
        createJobApplication(),
        JobApplicationStatusEnum.SHORTLISTED,
      );

      expect(notificationService.send).toHaveBeenCalledTimes(1);
    });

    it('notifies the candidate when the application is hired', async () => {
      await service.notifyStatusChanged(
        createJobApplication({ status: JobApplicationStatusEnum.SHORTLISTED }),
        JobApplicationStatusEnum.HIRED,
      );

      expect(notificationService.send).toHaveBeenCalledTimes(1);
    });

    it('does not notify when the status stays the same', async () => {
      await service.notifyStatusChanged(
        createJobApplication({ status: JobApplicationStatusEnum.SHORTLISTED }),
        JobApplicationStatusEnum.SHORTLISTED,
      );

      expect(notificationService.send).not.toHaveBeenCalled();
    });

    it('does not notify when the application is moved back to applied', async () => {
      await service.notifyStatusChanged(
        createJobApplication({ status: JobApplicationStatusEnum.SHORTLISTED }),
        JobApplicationStatusEnum.APPLIED,
      );

      expect(notificationService.send).not.toHaveBeenCalled();
    });
  });
});
