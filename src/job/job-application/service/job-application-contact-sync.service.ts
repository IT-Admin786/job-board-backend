import { Injectable, Logger, NotFoundException } from '@nestjs/common';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { UpdateContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { CreateApplicantContactInput } from '@/auth/contacts/type';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  ContactSyncApplication,
  JobApplicationQueueActionEnum,
  SyncCandidateChildrenJobData,
  SyncCandidateParams,
} from '@/job/job-application/types';
import {
  toContactAddress,
  toContactCertifications,
  toContactEducations,
  toContactEmploymentHistories,
} from '@/job/job-application/utils';
import { hasValue, safeDateFormat } from '@/shared/utils';
import { JobApplicationQueue } from './job-application-queue';

// Keeps the contact behind an application in step with it: creates or links
// a contact for a guest application, and fills in blanks of the contact an
// application is linked to. Shared by the apply form and the resume upload.
// Depends on the repository, not JobApplicationsService, which uses it.
@Injectable()
export class JobApplicationContactSyncService {
  private readonly logger = new Logger(JobApplicationContactSyncService.name);

  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly contactsService: ContactsService,
    private readonly contactEducationsService: ContactEducationsService,
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
    private readonly contactCertificationsService: ContactCertificationsService,
    private readonly contactAddressesService: ContactAddressesService,
    private readonly mobileNumbersService: MobileNumbersService,
    private readonly jobApplicationQueue: JobApplicationQueue,
  ) {}

  // Links the application to the contact with its email. With no such
  // contact, one is created from the application's fields and linked, in the
  // request, and its educations, employment histories, certifications and
  // address are copied by the application queue (see
  // syncCandidateChildrenById). An existing contact is linked in the request
  // too, but filled in from the application by the application queue (see
  // syncCandidateById), so the request doesn't wait for either. Best
  // effort: a failure is logged, never thrown, so it can't fail the save.
  // Returns the id of the contact linked, or null when none was.
  // The caller passes the application loaded with its lists and address,
  // which a new contact is created from.
  async createOrSyncContact(
    application: ContactSyncApplication,
  ): Promise<string | null> {
    try {
      if (!hasValue(application.email)) {
        return null;
      }

      const contact = await this.contactsService.findByEmail(application.email);

      if (contact === null) {
        const newContact = await this.createContactFromApplication(application);

        if (newContact === undefined) {
          return null;
        }

        const isNewContactLinked =
          await this.jobApplicationRepository.setContactId(
            application,
            newContact,
          );

        // Linked to another contact, or submitted, since it was read.
        if (!isNewContactLinked) {
          return null;
        }

        await this.queueCandidateSync(
          JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
          newContact.contactId,
          application.jobApplicationId,
        );

        return newContact.contactId;
      }

      const isLinked = await this.jobApplicationRepository.setContactId(
        application,
        contact,
      );

      // Linked to another contact, or submitted, since it was read.
      if (!isLinked) {
        return null;
      }

      await this.queueCandidateSync(
        JobApplicationQueueActionEnum.SYNC_CANDIDATE,
        contact.contactId,
        application.jobApplicationId,
      );

      return contact.contactId;
    } catch (error) {
      if (error instanceof Error) {
        this.logger.error(
          `Failed to save or sync contact with error: ${error.message}, and cause: ${String(error.cause)} and full error: ${error}`,
          error.stack,
        );
      }

      return null;
    }
  }

  // Fills in the linked contact from the application in the background (see
  // syncCandidateById and syncCandidateChildrenById). Best effort, like
  // createOrSyncContact: a failure is logged, never thrown, so it can't fail
  // the save.
  async queueCandidateSync(
    action: JobApplicationQueueActionEnum,
    contactId: string,
    jobApplicationId: string,
  ) {
    try {
      await this.jobApplicationQueue.add(action, {
        contactId,
        jobApplicationId,
      });
    } catch (error) {
      this.logger.error(
        `Failed to queue syncing contact ${contactId} from job application ${jobApplicationId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  // A contact needs a first name and an email; the other fields the
  // application has are copied when present. Its lists and address are
  // copied once the application is linked to it (see
  // syncCandidateChildrenById).
  async createContactFromApplication(application: ContactSyncApplication) {
    const { firstName, email } = application;

    if (!hasValue(firstName) || !hasValue(email)) {
      return;
    }

    const candidateFields: CreateApplicantContactInput = {
      firstName,
      lastName: hasValue(application.lastName) ? application.lastName : null,
      email,
    };

    if (hasValue(application.primaryMobile)) {
      candidateFields.mobile = application.primaryMobile;
    }

    // The same number twice would conflict with itself.
    if (
      hasValue(application.alternateMobile) &&
      application.alternateMobile !== application.primaryMobile
    ) {
      candidateFields.alternateMobile = application.alternateMobile;
    }

    const dob = safeDateFormat(application.dob);

    if (dob !== null) {
      candidateFields.dob = dob;
    }

    if (application.gender !== null) {
      candidateFields.gender = application.gender;
    }

    if (hasValue(application.linkedinUrl)) {
      candidateFields.linkedinUrl = application.linkedinUrl;
    }

    await this.removeConflictingFields(candidateFields);

    const contact =
      await this.contactsService.createApplicantContact(candidateFields);
    return contact;
  }

  // Fills in the logged-in candidate's blanks from their application, e.g.
  // one filled from a parsed resume. Queued, so the request doesn't wait for
  // it (see syncCandidateById).
  async syncCandidate(
    contact: ContactEntity,
    application: ContactSyncApplication,
  ) {
    await this.queueCandidateSync(
      JobApplicationQueueActionEnum.SYNC_CANDIDATE,
      contact.contactId,
      application.jobApplicationId,
    );
  }

  // Run by the application queue's SYNC_CANDIDATE job (see
  // JobApplicationProcessor), for a guest's existing contact linked to a
  // later application under the same email, or for the logged-in candidate.
  // Only blanks are filled: a field, mobile or address the contact already
  // has is kept, and a list (educations, employment histories,
  // certifications) is copied only when the contact has none of that kind
  // yet. Reloads the contact and the application with its lists; throws
  // NotFoundException when either is gone. Skipped when the application was
  // linked to another contact since the job was queued: a retry wouldn't
  // change that, so it isn't thrown.
  async syncCandidateById(data: SyncCandidateChildrenJobData) {
    const params = await this.loadSyncParams(data);

    if (params === null) {
      return;
    }

    await this.fillBlankContactFields(params.contact, params.application);
    await this.copyBlankContactLists(
      params.contact.contactId,
      params.application,
    );
  }

  // Run by the application queue's SYNC_CANDIDATE_CHILDREN job, once a
  // contact created from the application is linked to it: copies the
  // application's educations, employment histories, certifications and
  // address to the contact. Each kind is copied only when the contact has
  // none yet, so a retry doesn't copy it twice. Skipped like
  // syncCandidateById when the application no longer belongs to the contact.
  async syncCandidateChildrenById(data: SyncCandidateChildrenJobData) {
    const params = await this.loadSyncParams(data);

    if (params !== null) {
      await this.copyBlankContactLists(
        params.contact.contactId,
        params.application,
      );
    }
  }

  // ====== Helper functions ======

  // The contact and the application with its lists, or null when the
  // application no longer belongs to the contact.
  private async loadSyncParams({
    contactId,
    jobApplicationId,
  }: SyncCandidateChildrenJobData): Promise<SyncCandidateParams | null> {
    const contact = await this.contactsService.findOneById(contactId);
    const application = await this.findDetailsOrFail(jobApplicationId);

    if (application.contactId !== contactId) {
      this.logger.warn(
        `Skipped syncing contact ${contactId}: job application ${jobApplicationId} no longer belongs to it`,
      );
      return null;
    }

    return { contact, application };
  }

  private async findDetailsOrFail(jobApplicationId: string) {
    const application =
      await this.jobApplicationRepository.findDetailsById(jobApplicationId);

    if (application == null) {
      throw new NotFoundException('Job-application not found');
    }

    return application;
  }

  // Drops the mobile, alternate mobile and LinkedIn URL another contact
  // already has, so the
  // contact is still created, without them. The email isn't checked: no
  // contact has it, or this one would have been synced instead.
  private async removeConflictingFields(
    candidateFields: CreateApplicantContactInput,
  ) {
    const conflicts = await this.findConflictingFields(candidateFields);

    if (conflicts.mobile) {
      delete candidateFields.mobile;
    }

    if (conflicts.alternateMobile) {
      delete candidateFields.alternateMobile;
    }

    if (conflicts.linkedinUrl) {
      delete candidateFields.linkedinUrl;
    }
  }

  // Which of the given mobiles and LinkedIn URL a contact other than
  // ignoreId already has. None is checked when not given.
  private async findConflictingFields(
    fields: { mobile?: string; alternateMobile?: string; linkedinUrl?: string },
    ignoreId?: string,
  ) {
    const { mobile, alternateMobile, linkedinUrl } = fields;
    const conflicts = {
      mobile: false,
      alternateMobile: false,
      linkedinUrl: false,
    };
    const mobiles = [mobile, alternateMobile].filter(
      (value) => value !== undefined,
    );

    const conflictingContacts =
      await this.contactsService.findConflictingContacts(
        {
          mobiles: mobiles.length > 0 ? mobiles : undefined,
          linkedinUrl,
        },
        ignoreId,
      );

    for (const conflictingContact of conflictingContacts) {
      if (
        linkedinUrl !== undefined &&
        conflictingContact.linkedinUrl === linkedinUrl
      ) {
        conflicts.linkedinUrl = true;
      }

      if (
        mobile !== undefined &&
        (conflictingContact.mobiles ?? []).some(
          (contactMobile) => contactMobile.mobile === mobile,
        )
      ) {
        conflicts.mobile = true;
      }

      if (
        alternateMobile !== undefined &&
        (conflictingContact.mobiles ?? []).some(
          (contactMobile) => contactMobile.mobile === alternateMobile,
        )
      ) {
        conflicts.alternateMobile = true;
      }
    }

    return conflicts;
  }

  // Sets the guest contact's blank last name, gender, LinkedIn URL and mobile
  // from the application. The mobile and LinkedIn URL are skipped when
  // another contact already has them.
  private async fillBlankContactFields(
    contact: ContactEntity,
    application: ContactSyncApplication,
  ) {
    const { contactId } = await this.contactsService.findOneById(
      contact.contactId,
    );

    // The mobile and LinkedIn URL to fill in, unless another contact
    // already has them: either would make the write fail with a conflict.
    const mobile =
      (contact.mobiles ?? []).length === 0 &&
      hasValue(application.primaryMobile)
        ? application.primaryMobile
        : undefined;
    const linkedinUrl =
      contact.linkedinUrl === null && hasValue(application.linkedinUrl)
        ? application.linkedinUrl
        : undefined;
    const conflicts = await this.findConflictingFields(
      { mobile, linkedinUrl },
      contactId,
    );

    const candidateFields: UpdateContactDto = {};

    if (contact.lastName === null && hasValue(application.lastName)) {
      candidateFields.lastName = application.lastName;
    }

    if (contact.gender === null && hasValue(application.gender)) {
      candidateFields.gender = application.gender;
    }

    if (linkedinUrl !== undefined && !conflicts.linkedinUrl) {
      candidateFields.linkedinUrl = linkedinUrl;
    }

    if (Object.keys(candidateFields).length > 0) {
      await this.contactsService.update(contactId, candidateFields);
    }

    if (mobile !== undefined && !conflicts.mobile) {
      await this.mobileNumbersService.create({
        contactId,
        mobile,
        verified: false,
      });
    }
  }

  // Copies the application's educations, employment histories,
  // certifications and address to the contact, each kind only when the
  // contact has none of it yet.
  private async copyBlankContactLists(
    contactId: string,
    application: ContactSyncApplication,
  ) {
    // limit: 1 since only whether the contact has any is needed.
    // Each list is checked and copied on its own, all in parallel: separate
    // tables, and none locks the contact.
    await Promise.all([
      this.copyListIfContactHasNone(
        () => this.contactEducationsService.findAll({ contactId, limit: 1 }),
        toContactEducations(application),
        (educations) =>
          this.contactEducationsService.upsertMany({ contactId, educations }),
      ),
      this.copyListIfContactHasNone(
        () =>
          this.contactEmploymentHistoriesService.findAll({
            contactId,
            limit: 1,
          }),
        toContactEmploymentHistories(application),
        (employmentHistories) =>
          this.contactEmploymentHistoriesService.upsertMany({
            contactId,
            employmentHistories,
          }),
      ),
      this.copyListIfContactHasNone(
        () =>
          this.contactCertificationsService.findAll({ contactId, limit: 1 }),
        toContactCertifications(application),
        (certifications) =>
          this.contactCertificationsService.upsertMany({
            contactId,
            certifications,
          }),
      ),
    ]);

    const address = toContactAddress(application, contactId);

    if (address != null) {
      const { total: addressCount } =
        await this.contactAddressesService.findAll({ contactId, limit: 1 });

      if (addressCount === 0) {
        await this.contactAddressesService.create(address);
      }
    }
  }

  // Writes the application's items unless there are none to copy or the
  // contact already has some of that kind. The count query is skipped when
  // there's nothing to copy.
  private async copyListIfContactHasNone<T>(
    countContactItems: () => Promise<{ total: number }>,
    items: T[],
    write: (items: T[]) => Promise<unknown>,
  ) {
    if (items.length === 0) {
      return;
    }

    const { total } = await countContactItems();

    if (total === 0) {
      await write(items);
    }
  }
}
