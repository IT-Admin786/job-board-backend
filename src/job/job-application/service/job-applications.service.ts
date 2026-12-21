import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { isValid, parseISO } from 'date-fns';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactDocumentsService } from '@/auth/contact-documents/service';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { UpdateContactDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { CreateApplicantContactInput } from '@/auth/contacts/type';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { env } from '@/env';
import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivitiesService } from '@/job/job-application-activities/service';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import {
  ApplicantDetailsResponseDto,
  ApplicantFilterCountsResponseDto,
  ApplicantScreeningAnswersResponseDto,
  ApplicantWithDocumentsResponseDto,
  CreateJobApplicationDto,
  FindApplicantDocumentsDto,
  FindApplicantFilterCountsDto,
  FindApplicantLocationsDto,
  FindApplicantNavigationDto,
  FindApplicantsDto,
  FindCandidateApplicationsDto,
  FindJobApplicationDto,
  FindRecentApplicantsDto,
  JobApplicationPublicResponse,
  JobApplicationPublicSaveResponse,
  SubmitJobApplicationDto,
  UpdateJobApplicationDto,
  UpdateJobApplicationStatusDto,
  UpdatePublicJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  ApplicantFilterCountRow,
  ApplicantLocation,
  ApplicationDateFilterEnum,
  ApplicationFile,
  CandidateApplicationDetails,
  CandidateApplicationStatusCounts,
  DraftUpdateAttachments,
  DraftUpdateResult,
  JobApplicationCompletenessInput,
  JobApplicationConflictInput,
  JobApplicationQueueActionEnum,
  JobApplicationSubmission,
  JobApplicationTokenPayload,
  SyncCandidateChildrenJobData,
  SyncGuestCandidateParams,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import {
  getApplicationToken,
  toContactAddress,
  toContactCertifications,
  toContactEducations,
  toContactEmploymentHistories,
  toJobApplicationPublicResponse,
} from '@/job/job-application/utils';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { CreateJobAttachmentInput } from '@/job/job-attachments/types';
import { toJobAttachmentFile } from '@/job/job-attachments/utils';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { FindSimilarJobsDto } from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { isEmployerJobOwner } from '@/job/jobs/utils';
import { JobApplicationStatusEnum, ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules';
import { FileUploadFolderEnum } from '@/shared/types';
import { capitalize, hasValue } from '@/shared/utils';
import { JobApplicationNotificationsService } from './job-application-notifications.service';
import { JobApplicationQueue } from './job-application-queue';

@Injectable()
export class JobApplicationsService {
  private readonly logger = new Logger(JobApplicationsService.name);

  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobsService: JobsService,
    private readonly fileUploadService: FileUploadService,
    private readonly jobAttachmentsService: JobAttachmentsService,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
    private readonly jobApplicationActivitiesService: JobApplicationActivitiesService,
    private readonly jobApplicationNotificationsService: JobApplicationNotificationsService,
    private readonly contactDocumentsService: ContactDocumentsService,
    private readonly contactsService: ContactsService,
    private readonly contactEducationsService: ContactEducationsService,
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
    private readonly contactCertificationsService: ContactCertificationsService,
    private readonly contactAddressesService: ContactAddressesService,
    private readonly mobileNumbersService: MobileNumbersService,
    private readonly jwtService: JwtService,
    private readonly jobApplicationQueue: JobApplicationQueue,
  ) {}

  /**
   * jobId must reference an existing job (404 otherwise). Every candidate
   * field is filled in afterwards from the parsed resume — see
   * ResumeService.uploadAndParse — not supplied at creation.
   */
  async create(jobId: string, contactId?: string) {
    await this.findJobOpenToApply(jobId);

    // A draft until the candidate submits it — see submitIfReady.
    return this.jobApplicationRepository.create({
      jobId,
      status: JobApplicationStatusEnum.DRAFT,
      contactId,
    });
  }

  async saveJobApplicationPublic(
    dto: CreateJobApplicationDto,
    resume?: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationPublicSaveResponse> {
    await this.checkNotVerifiedAccountEmail(dto.email);
    const application = await this.saveJobApplication(dto, resume, coverLetter);

    await this.createOrSyncContact(application);

    const token = await getApplicationToken(this.jwtService, application);
    return { application: toJobApplicationPublicResponse(application), token };
  }

  // Links the application to the contact with its email. With no such
  // contact, one is created from the application and linked, in the
  // request. An existing contact is linked in the request too, but filled
  // in from the application by the application queue (see
  // syncGuestCandidateById), so the request doesn't wait for it. Best
  // effort: a failure is logged, never thrown, so it can't fail the save.
  async createOrSyncContact(application: JobApplicationEntity): Promise<void> {
    try {
      if (!hasValue(application.email)) {
        return;
      }

      const contact = await this.contactsService.findByEmail(application.email);

      if (contact === null) {
        const newContact = await this.createContactFromApplication(application);

        if (newContact !== undefined) {
          await this.jobApplicationRepository.setContactId(
            application,
            newContact,
          );
        }

        return;
      }

      const isLinked = await this.jobApplicationRepository.setContactId(
        application,
        contact,
      );

      // Linked to another contact, or submitted, since it was read.
      if (!isLinked) {
        return;
      }

      await this.queueCandidateSync(
        contact.contactId,
        application.jobApplicationId,
      );
    } catch (error) {
      if (error instanceof Error) {
        this.logger.error(
          `Failed to save or sync contact with error: ${error.message}, and cause: ${String(error.cause)} and full error: ${error}`,
          error.stack,
        );
      }
    }
  }

  // Fills in the linked contact from the application in the background (see
  // syncGuestCandidateById). Best effort, like createOrSyncContact: a failure
  // is logged, never thrown, so it can't fail the save.
  private async queueCandidateSync(
    contactId: string,
    jobApplicationId: string,
  ) {
    try {
      await this.jobApplicationQueue.add(
        JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
        { contactId, jobApplicationId },
      );
    } catch (error) {
      this.logger.error(
        `Failed to queue syncing contact ${contactId} from job application ${jobApplicationId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  async createContactFromApplication(application: JobApplicationEntity) {
    const missingFields = await this.findMissingFields({
      ...application,
      hasResume: application.resumeId !== null,
    });

    if (
      missingFields.length > 0 ||
      application.firstName === null ||
      application.lastName === null ||
      application.email === null
    ) {
      return;
    }

    const candidateFields: CreateApplicantContactInput = {
      firstName: application.firstName,
      lastName: application.lastName,
      email: application.email,
    };

    if (application.primaryMobile !== null) {
      candidateFields.mobile = application.primaryMobile;
    }

    if (application.gender !== null) {
      candidateFields.gender = application.gender;
    }

    if (application.linkedinUrl !== null) {
      candidateFields.linkedinUrl = application.linkedinUrl;
    }

    await this.removeConflictingFields(candidateFields);

    const contact =
      await this.contactsService.createApplicantContact(candidateFields);
    const { contactId } = contact;

    const educations = toContactEducations(application);
    const employmentHistories = toContactEmploymentHistories(application);
    const certifications = toContactCertifications(application);

    // Separate tables and none locks the contact, so they run in parallel.
    // An empty list is skipped: there's nothing to write.
    await Promise.all([
      educations.length > 0 &&
        this.contactEducationsService.upsertMany({ contactId, educations }),
      employmentHistories.length > 0 &&
        this.contactEmploymentHistoriesService.upsertMany({
          contactId,
          employmentHistories,
        }),
      certifications.length > 0 &&
        this.contactCertificationsService.upsertMany({
          contactId,
          certifications,
        }),
    ]);

    const address = toContactAddress(application, contactId);

    if (address != null) {
      await this.contactAddressesService.create(address);
    }

    return contact;
  }

  // Drops the mobile and LinkedIn URL another contact already has, so the
  // contact is still created, without them. The email isn't checked: no
  // contact has it, or this one would have been synced instead.
  private async removeConflictingFields(
    candidateFields: CreateApplicantContactInput,
  ) {
    const conflicts = await this.findConflictingFields(candidateFields);

    if (conflicts.mobile) {
      delete candidateFields.mobile;
    }

    if (conflicts.linkedinUrl) {
      delete candidateFields.linkedinUrl;
    }
  }

  // Which of the given mobile and LinkedIn URL a contact other than ignoreId
  // already has. Neither is checked when not given.
  private async findConflictingFields(
    fields: { mobile?: string; linkedinUrl?: string },
    ignoreId?: string,
  ) {
    const { mobile, linkedinUrl } = fields;
    const conflicts = { mobile: false, linkedinUrl: false };

    const conflictingContacts =
      await this.contactsService.findConflictingContacts(
        {
          mobiles: mobile !== undefined ? [mobile] : undefined,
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
    }

    return conflicts;
  }

  // Fills in a guest contact (no verified email) from a later application
  // under the same email. Only blanks are filled: a field, mobile or address
  // the contact already has is kept, and a list (educations, employment
  // histories, certifications) is copied only when the contact has none of
  // that kind yet. A contact with a verified email is a real account, which
  // its owner keeps up to date, so it's left alone.
  // Run by the application queue's SYNC_CANDIDATE_CHILDREN job (see
  // JobApplicationProcessor): reloads the contact and the application with
  // its lists, then syncs them. Throws NotFoundException when either is gone.
  // Skipped when the application was linked to another contact since the job
  // was queued: a retry wouldn't change that, so it isn't thrown.
  async syncGuestCandidateById({
    contactId,
    jobApplicationId,
  }: SyncCandidateChildrenJobData) {
    const contact = await this.contactsService.findOneById(contactId);
    const application = await this.findById(jobApplicationId);

    if (application.contactId !== contactId) {
      this.logger.warn(
        `Skipped syncing contact ${contactId}: job application ${jobApplicationId} no longer belongs to it`,
      );
      return;
    }

    await this.syncGuestCandidate({ contact, application });
  }

  async syncGuestCandidate({ contact, application }: SyncGuestCandidateParams) {
    const { contactId } = contact;

    await this.fillBlankContactFields(contact, application);
    await this.copyBlankContactLists(contactId, application);
  }

  // Sets the guest contact's blank last name, gender, LinkedIn URL and mobile
  // from the application. The mobile and LinkedIn URL are skipped when
  // another contact already has them.
  private async fillBlankContactFields(
    contact: ContactEntity,
    application: JobApplicationEntity,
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
    application: JobApplicationEntity,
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

  async saveJobApplication(
    dto: CreateJobApplicationDto,
    resume?: Express.Multer.File,
    coverLetter?: Express.Multer.File,
    contact?: ContactEntity | null,
  ): Promise<JobApplicationEntity> {
    const { useProfileResume, coverLetterDocumentId, ...applicationDto } = dto;

    await this.findJobOpenToApply(applicationDto.jobId);
    await this.checkForConflict({
      jobId: applicationDto.jobId,
      email: applicationDto.email,
      primaryMobile: applicationDto.primaryMobile,
    });

    const files = await this.resolveApplicationFiles(contact, {
      resume,
      coverLetter,
      useProfileResume,
      coverLetterDocumentId,
    });

    if (files.resume == null) {
      throw new BadRequestException('Resume is required');
    }

    const created = await this.jobApplicationRepository.createPublic(
      // A logged-in candidate owns the application from the start.
      { ...applicationDto, contactId: contact?.contactId },
      this.attachFiles.bind(this),
      files.resume,
      files.coverLetter,
    );

    return this.findWithAttachmentsOrFail(created.jobApplicationId);
  }

  // Only the logged-in candidate the application belongs to may update it.
  async updateJobApplication(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    resume: Express.Multer.File | undefined,
    coverLetter: Express.Multer.File | undefined,
    contact: ContactEntity,
  ) {
    const { useProfileResume, coverLetterDocumentId, ...applicationDto } = dto;

    const existing = await this.findOneOrFail(jobApplicationId);

    this.checkIsDraft(existing);
    this.assertOwner(existing, contact);

    const { jobApplication } = await this.applyUpdate(
      existing,
      applicationDto,
      () =>
        this.resolveApplicationFiles(contact, {
          resume,
          coverLetter,
          useProfileResume,
          coverLetterDocumentId,
        }),
    );

    // Saving submits the application once it's complete and the job has no
    // screening questions; otherwise it stays a draft. Both are checked
    // after the save: the saved row holds what the update actually wrote
    // (a null sent for a field clears it), and a question an employer added
    // during the upload still leaves a draft the applicant can answer.
    const missingFields = await this.findMissingFields({
      ...jobApplication,
      hasResume: jobApplication.resumeId != null,
    });

    // submit() sends the submitted notification once the application is
    // actually submitted.
    if (
      missingFields.length === 0 &&
      !(await this.hasScreeningQuestions(existing.jobId))
    ) {
      await this.submit(jobApplicationId, contact.contactId);
    }

    return this.findWithAttachmentsOrFail(jobApplicationId);
  }

  // Guest edit of a draft, e.g. one created by POST /job-applications/resume.
  // Takes only uploaded files; profile documents need login. The application
  // stays a draft: a guest can't submit it, the candidate does through
  // submitCandidateApplication once logged in.
  async updatePublicJobApplication(
    jobApplicationId: string,
    dto: UpdatePublicJobApplicationDto,
    resume?: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationPublicResponse> {
    const existing = await this.findOneOrFail(jobApplicationId);
    const { token, ...restOfDto } = dto;
    await this.verifyApplicationToken(existing, token);

    this.checkIsDraft(existing);
    await this.checkNotVerifiedAccountEmail(restOfDto.email ?? existing.email);

    // Linked to an existing contact with its email in the update's
    // transaction, see JobApplicationRepository.updatePublic.
    const { linkedContactId } = await this.applyUpdate(
      existing,
      restOfDto,
      () => Promise.resolve({ resume, coverLetter }),
      true,
    );

    // Loaded with its lists and address, which a new contact is created
    // from.
    const application = await this.findWithAttachmentsOrFail(jobApplicationId);

    // An application already linked to a contact keeps it. Without a
    // contact for its email, one is created from it.
    if (linkedContactId !== null) {
      await this.queueCandidateSync(linkedContactId, jobApplicationId);
    } else if (application.contactId === null) {
      await this.createOrSyncContact(application);
    }

    return toJobApplicationPublicResponse(application);
  }

  // Shared by the candidate and public updates, after the caller has checked
  // the application is a draft it may change. Only saves it: submitting is
  // up to the caller. Resolving files only looks up
  // profile documents; uploads happen after every check, so nothing is
  // uploaded for a rejected update. If it's submitted by another request
  // meanwhile, the save rejects it and the uploads are discarded.
  private async applyUpdate(
    existing: JobApplicationEntity,
    dto: UpdateJobApplicationDto,
    resolveFiles: () => Promise<{
      resume?: ApplicationFile;
      coverLetter?: ApplicationFile;
    }>,
    linkContact = false,
  ) {
    const { jobApplicationId } = existing;

    await this.findJobOpenToApply(existing.jobId);

    // The dto is partial, so check against the values the application will
    // have after the update rather than only the fields being sent.
    await this.checkForConflict({
      jobId: existing.jobId,
      email: dto.email ?? existing.email,
      primaryMobile: dto.primaryMobile ?? existing.primaryMobile,
      ignoreId: jobApplicationId,
    });

    // Uploaded before the save, which holds a lock on the application: the
    // lock covers only the quick queries, never a file upload.
    const attachments = await this.uploadDraftAttachments(
      jobApplicationId,
      await resolveFiles(),
    );
    const uploadedIds = Object.values(attachments);

    let result: DraftUpdateResult | undefined;
    try {
      // Checks again that it's still a draft, on the locked row: another
      // request may have submitted it since it was read above.
      result = await this.jobApplicationRepository.updatePublic(
        jobApplicationId,
        dto,
        attachments,
        this.checkIsDraft.bind(this),
        linkContact,
      );
    } catch (error) {
      await this.discardAttachments(uploadedIds);
      throw error;
    }

    if (result == null) {
      await this.discardAttachments(uploadedIds);
      throw new NotFoundException('Job-application not found');
    }

    const { jobApplication, replacedAttachmentIds, linkedContactId } = result;
    await this.discardAttachments(replacedAttachmentIds);

    return { jobApplication, linkedContactId };
  }

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }

  async findAll(dto: FindJobApplicationDto) {
    const [data, total] = await this.jobApplicationRepository.findAll(dto);

    return { data, total };
  }

  async findCandidateApplications(
    candidate: ContactEntity,
    dto: FindCandidateApplicationsDto,
  ) {
    const [data, total] =
      await this.jobApplicationRepository.findCandidateApplications(
        candidate.contactId,
        dto,
      );

    return { data, total };
  }

  // Everything the detail page shows in one call. The three queries run in
  // parallel; the screening answers and timeline are only returned once the
  // application is found to be the candidate's.
  async findCandidateApplicationDetails(
    candidate: ContactEntity,
    jobApplicationId: string,
  ): Promise<CandidateApplicationDetails> {
    const [jobApplication, screeningQuestions, timeline] = await Promise.all([
      this.jobApplicationRepository.findCandidateApplicationDetails(
        candidate.contactId,
        jobApplicationId,
      ),
      this.jobScreeningQuestionsService.findAnsweredForCandidate(
        jobApplicationId,
      ),
      this.jobApplicationActivitiesService.findCandidateTimeline(
        jobApplicationId,
      ),
    ]);

    if (jobApplication == null) {
      throw new NotFoundException('Job-application not found');
    }

    return {
      ...jobApplication,
      screeningQuestions,
      timeline,
    };
  }

  // Open jobs near the applied job in its category; kept apart from the
  // details so the page doesn't wait on them.
  async findCandidateSimilarJobs(
    candidate: ContactEntity,
    jobApplicationId: string,
    dto: FindSimilarJobsDto,
  ) {
    const job = await this.jobApplicationRepository.findCandidateApplicationJob(
      candidate.contactId,
      jobApplicationId,
    );

    if (job == null) {
      throw new NotFoundException('Job-application not found');
    }

    return this.jobsService.findSimilarJobs(job, dto);
  }

  // Every status is present, with 0 when the candidate has none in it.
  async countCandidateApplicationsByStatus(
    candidate: ContactEntity,
  ): Promise<CandidateApplicationStatusCounts> {
    const rows =
      await this.jobApplicationRepository.countCandidateApplicationsByStatus(
        candidate.contactId,
      );
    const counts: CandidateApplicationStatusCounts = {
      all: 0,
      [JobApplicationStatusEnum.APPLIED]: 0,
      [JobApplicationStatusEnum.SHORTLISTED]: 0,
      [JobApplicationStatusEnum.HIRED]: 0,
      [JobApplicationStatusEnum.REJECTED]: 0,
    };

    for (const row of rows) {
      const count = Number(row.count);
      counts[row.status] = count;
      counts.all += count;
    }

    return counts;
  }

  // Applicants to the employer's jobs: those of their school plus every job
  // they posted.
  async findRecentApplicants(
    employer: ContactEntity,
    dto: FindRecentApplicantsDto,
  ) {
    const [data, total] =
      await this.jobApplicationRepository.findRecentApplicants(
        await this.jobsService.getEmployerJobOwner(employer),
        dto,
      );

    return { data, total };
  }

  // Same job scoping as findRecentApplicants.
  async findApplicants(employer: ContactEntity, dto: FindApplicantsDto) {
    this.validateApplicantFilters(dto);

    const [data, total] = await this.jobApplicationRepository.findApplicants(
      await this.jobsService.getEmployerJobOwner(employer),
      dto,
    );

    return { data, total };
  }

  private validateApplicantFilters(dto: FindApplicantNavigationDto) {
    // Discard the time and offset, just as the repository's date casts do.
    // IsDateString lets impossible days like 2026-02-30 through, which the
    // database cast would reject with a 500.
    const calendarDay = (value: string, field: string) => {
      const day = value.slice(0, 10);

      if (!isValid(parseISO(day))) {
        throw new BadRequestException(`${field} must be a valid date`);
      }

      return day;
    };
    const dateFrom =
      dto.dateFrom != null ? calendarDay(dto.dateFrom, 'dateFrom') : null;
    const dateTo =
      dto.dateTo != null ? calendarDay(dto.dateTo, 'dateTo') : null;

    if (dateFrom != null && dateTo != null && dateFrom > dateTo) {
      throw new BadRequestException('dateFrom must not be after dateTo');
    }

    if (
      dto.minYearsOfExperience !== undefined &&
      dto.maxYearsOfExperience !== undefined &&
      dto.minYearsOfExperience > dto.maxYearsOfExperience
    ) {
      throw new BadRequestException(
        'minYearsOfExperience must not be greater than maxYearsOfExperience',
      );
    }
  }

  // Location filter options for the applicants list; same job scoping as
  // findApplicants, so another employer's job id returns no locations.
  async findApplicantLocations(
    employer: ContactEntity,
    dto: FindApplicantLocationsDto,
  ): Promise<ApplicantLocation[]> {
    const rows = await this.jobApplicationRepository.findApplicantLocations(
      await this.jobsService.getEmployerJobOwner(employer),
      dto,
    );

    return rows.map((row) => ({ ...row, count: Number(row.count) }));
  }

  // Option counts for the applicant filters. Every stage (except draft) and
  // both yes/no answers are listed, zeros included, so each option can show
  // its count.
  async countApplicantFilterOptions(
    employer: ContactEntity,
    dto: FindApplicantFilterCountsDto,
  ): Promise<ApplicantFilterCountsResponseDto> {
    this.validateApplicantFilters(dto);

    const rows =
      await this.jobApplicationRepository.countApplicantFilterOptions(
        await this.jobsService.getEmployerJobOwner(employer),
        dto,
      );
    const countOf = <T>(counted: ApplicantFilterCountRow<T>[], value: T) =>
      Number(counted.find((row) => row.value === value)?.count ?? 0);
    const withCounts = <T>(
      counted: ApplicantFilterCountRow<T>[],
      values: T[],
    ) => values.map((value) => ({ value, count: countOf(counted, value) }));

    return {
      stage: withCounts(
        rows.stage,
        Object.values(JobApplicationStatusEnum).filter(
          (status) => status !== JobApplicationStatusEnum.DRAFT,
        ),
      ),
      isAuthorizedToWork: withCounts(rows.isAuthorizedToWork, [true, false]),
      willingToRelocate: withCounts(rows.willingToRelocate, [true, false]),
      location: rows.location.map(({ value, count }) => ({
        value,
        count: Number(count),
      })),
      applicationDate: withCounts(
        rows.applicationDate,
        Object.values(ApplicationDateFilterEnum),
      ),
    };
  }

  // Same job scoping as findApplicants: an application to another employer's
  // job (or a draft) is reported as not found rather than forbidden, so its
  // existence isn't revealed.
  // navigation is the previous/next applicant in the list findApplicants
  // returns for the same filters and sort; its neighbours are null when the
  // applicant doesn't match the filters.
  async findApplicantDetails(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: FindApplicantNavigationDto,
  ): Promise<ApplicantDetailsResponseDto> {
    this.validateApplicantFilters(dto);

    const owner = await this.jobsService.getEmployerJobOwner(employer);
    const jobApplication =
      await this.jobApplicationRepository.findApplicantDetails(
        owner,
        jobApplicationId,
      );

    if (jobApplication == null) {
      throw new NotFoundException('Job-application not found');
    }

    const navigation =
      await this.jobApplicationRepository.findApplicantNavigation(
        owner,
        jobApplicationId,
        dto,
      );

    return Object.assign(jobApplication, { navigation });
  }

  // Same school scoping as findApplicantDetails. Only questions the
  // applicant answered are loaded, each with its options, ideal answers and
  // the applicant's answers. A question is matched when every answer is
  // ideal (isIdeal is set when the answer is stored).
  async findApplicantScreeningAnswers(
    employer: ContactEntity,
    jobApplicationId: string,
  ): Promise<ApplicantScreeningAnswersResponseDto> {
    await this.findEmployerApplicationOrFail(employer, jobApplicationId);

    const answers =
      await this.jobApplicationRepository.findQuestionAnswers(jobApplicationId);

    const questions =
      answers.length !== 0
        ? await this.jobScreeningQuestionsService.findByIds(
            [
              ...new Set(
                answers.map((answer) => answer.jobScreeningQuestionId),
              ),
            ],
            jobApplicationId,
          )
        : [];

    // Questions without an ideal answer or numeric range are not evaluated.
    const evaluatedQuestions = questions.filter(
      ({ idealAnswers, minValue, maxValue }) =>
        idealAnswers.length > 0 || minValue !== null || maxValue !== null,
    );
    const matchedQuestions = evaluatedQuestions.filter(
      ({ applicationAnswers }) =>
        applicationAnswers.every(({ isIdeal }) => isIdeal),
    ).length;
    const unmatchedQuestions = evaluatedQuestions.length - matchedQuestions;

    const totalApplicableQuestions = matchedQuestions + unmatchedQuestions;

    return {
      jobApplicationId,
      matchScore: {
        percentage:
          totalApplicableQuestions !== 0
            ? Math.round((matchedQuestions / totalApplicableQuestions) * 100)
            : null,
        matchedQuestions,
        unmatchedQuestions,
        notEvaluatedQuestions: questions.length - totalApplicableQuestions,
        totalApplicableQuestions,
      },
      questions,
    };
  }

  // Every applicant of the employer's jobs (same job scoping as
  // findApplicants) with their current resume, cover letter and
  // certifications.
  async findApplicantsWithDocuments(
    employer: ContactEntity,
    dto: FindApplicantDocumentsDto,
  ): Promise<{ data: ApplicantWithDocumentsResponseDto[]; total: number }> {
    const [applications, total] =
      await this.jobApplicationRepository.findApplicantsWithDocuments(
        await this.jobsService.getEmployerJobOwner(employer),
        dto,
      );

    const data = plainToInstance(
      ApplicantWithDocumentsResponseDto,
      applications,
      { excludeExtraneousValues: true },
    );

    return { data, total };
  }

  // Same school scoping as findApplicantDetails.
  async findApplicantActivities(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: FindJobApplicationActivityDto,
  ) {
    await this.findEmployerApplicationOrFail(employer, jobApplicationId);

    return this.jobApplicationActivitiesService.findAll(jobApplicationId, dto);
  }

  // Same scope as findApplicantDetails (EMPLOYER_JOB_SCOPE): the job is at
  // the employer's school, or the employer posted it, which covers an
  // employer without a school. An application outside it (or a draft) is
  // reported as not found rather than forbidden, so its existence isn't
  // revealed. Also used by JobApplicationNotesService to scope notes.
  async findEmployerApplicationOrFail(
    employer: ContactEntity,
    jobApplicationId: string,
  ) {
    const owner = await this.jobsService.getEmployerJobOwner(employer);
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);
    const isEmployerJob =
      jobApplication != null && isEmployerJobOwner(owner, jobApplication.job);

    if (
      jobApplication == null ||
      !isEmployerJob ||
      jobApplication.status === JobApplicationStatusEnum.DRAFT
    ) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  // The application with its details, as the admin and status update
  // responses return it.
  async findById(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findDetailsById(jobApplicationId);

    if (jobApplication == null) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  // Used by ResumeService.applyCandidateFields: an earlier application for
  // the same job with the same parsed email or primary mobile is replaced
  // by this one. The old resume files are only deleted from storage once
  // the database change has committed, and best effort — a storage failure
  // leaves an orphaned file rather than failing the upload.
  async replaceDuplicatesAndUpdateCandidateFields(
    jobApplicationId: string,
    jobId: string,
    fields: UpdateCandidateFieldsInput,
  ) {
    const removedAttachmentUrls =
      await this.jobApplicationRepository.runReplaceDuplicates(
        jobApplicationId,
        jobId,
        fields,
      );

    if (removedAttachmentUrls.length === 0) {
      return;
    }

    await this.fileUploadService
      .deleteMany(removedAttachmentUrls)
      .catch((error) => {
        this.logger.warn(
          `Failed to delete replaced job application files: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
  }

  async updateStatus(
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findOneOrFail(jobApplicationId);

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: jobApplication.reviewedAt ?? new Date(),
    });

    await this.recordStatusUpdateActivities(jobApplication, dto);
    await this.jobApplicationNotificationsService.notifyStatusChanged(
      jobApplication,
      dto.status,
    );

    return this.findById(jobApplicationId);
  }

  // Employer side of updateStatus: same logic, scoped to the employer's
  // school (404 otherwise) and the activities are attributed to the employer.
  async updateApplicantStatus(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: jobApplication.reviewedAt ?? new Date(),
    });

    await this.recordStatusUpdateActivities(
      jobApplication,
      dto,
      employer.contactId,
    );
    await this.jobApplicationNotificationsService.notifyStatusChanged(
      jobApplication,
      dto.status,
    );

    return this.findById(jobApplicationId);
  }

  // performedBy is null for the admin API, which has no logged-in contact.
  private async recordStatusUpdateActivities(
    jobApplication: JobApplicationEntity,
    dto: UpdateJobApplicationStatusDto,
    performedBy: string | null = null,
  ) {
    const { jobApplicationId } = jobApplication;

    if (jobApplication.reviewedAt == null) {
      await this.jobApplicationActivitiesService.record({
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.REVIEWED,
        description: 'Application reviewed',
        performedBy,
      });
    }

    if (jobApplication.status !== dto.status) {
      await this.jobApplicationActivitiesService.record({
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.STATUS_CHANGED,
        description: `Moved to ${capitalize(dto.status)}`,
        status: dto.status,
        performedBy,
      });
    }
  }

  // Once submitted, the candidate can't change the application or its
  // screening answers.
  checkIsDraft(jobApplication: Pick<JobApplicationEntity, 'status'>) {
    if (jobApplication.status !== JobApplicationStatusEnum.DRAFT) {
      throw new ConflictException(
        'This application is already submitted and cannot be changed',
      );
    }
  }

  // Marks a draft as applied. Also called by
  // JobApplicationQuestionAnswersService once the screening answers are saved.
  // An overlapping request (e.g. a double-clicked submit) may already have
  // submitted it, after both passed the draft check: only the request whose
  // update changed the row records the activity and sends the notification.
  // Returns whether this call submitted it. ownerContactId, when given, must
  // still own it at the moment of the update.
  async submit(
    jobApplicationId: string,
    ownerContactId?: string,
  ): Promise<boolean> {
    const submission: JobApplicationSubmission = {
      status: JobApplicationStatusEnum.APPLIED,
      appliedAt: new Date(),
    };

    const isSubmitted = await this.jobApplicationRepository.submit(
      jobApplicationId,
      submission,
      ownerContactId,
    );

    if (!isSubmitted) {
      return false;
    }

    await this.jobApplicationActivitiesService.record({
      jobApplicationId,
      activityType: JobApplicationActivityTypeEnum.APPLIED,
      description: 'Application received',
      status: JobApplicationStatusEnum.APPLIED,
    });

    await this.jobApplicationNotificationsService.notifySubmitted(
      await this.findOneOrFail(jobApplicationId),
    );

    return true;
  }

  // The logged-in candidate submits one of their drafts, e.g. one they
  // started as a guest. A job with screening questions is submitted by
  // saving the answers instead.
  async submitCandidateApplication(
    candidate: ContactEntity,
    jobApplicationId: string,
  ): Promise<CandidateApplicationDetails> {
    const jobApplication = await this.findOneOrFail(jobApplicationId);

    this.assertOwner(jobApplication, candidate);
    this.checkIsDraft(jobApplication);
    await this.findJobOpenToApply(jobApplication.jobId);
    await this.checkIsComplete({
      ...jobApplication,
      hasResume: jobApplication.resumeId != null,
    });

    if (await this.hasScreeningQuestions(jobApplication.jobId)) {
      throw new BadRequestException(
        'Answer the screening questions to submit this application',
      );
    }

    // Another request submitted it, or relinked it to another contact, after
    // the checks above.
    if (!(await this.submit(jobApplicationId, candidate.contactId))) {
      throw new ConflictException('This application is already submitted');
    }

    return this.findCandidateApplicationDetails(candidate, jobApplicationId);
  }

  private async hasScreeningQuestions(jobId: string) {
    const screeningQuestions =
      await this.jobScreeningQuestionsService.findByJobId(jobId);

    return screeningQuestions.length > 0;
  }

  // A draft can lack fields the apply form requires, e.g. one created by a
  // resume upload whose parsing failed. Checked with the create request's
  // own rules before the draft is submitted; it stays a draft otherwise.
  async checkIsComplete(values: JobApplicationCompletenessInput) {
    const messages = await this.findMissingFields(values);

    if (messages.length > 0) {
      throw new BadRequestException(messages);
    }
  }

  // One message per field the application still needs before it can be
  // submitted; empty when it's complete.
  private async findMissingFields(
    values: JobApplicationCompletenessInput,
  ): Promise<string[]> {
    // A draft stores missing fields as null, which the required fields
    // reject.
    const errors = await validate(
      plainToInstance(SubmitJobApplicationDto, {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        primaryMobile: values.primaryMobile,
      }),
    );

    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    if (!values.hasResume) {
      messages.push('Resume is required');
    }

    return messages;
  }

  // Creates the attachment and makes it the application's current resume in
  // one transaction, e.g. the one a resume upload creates its draft from.
  createResume(input: CreateJobAttachmentInput) {
    return this.jobApplicationRepository.createResume(input);
  }

  private async findOneOrFail(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);

    if (jobApplication == null) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  // A job whose school staff haven't verified yet doesn't take applications.
  // Jobs posted without a school aren't affected. Every path that submits an
  // application checks this first - submit itself doesn't.
  async findJobOpenToApply(jobId: string) {
    const job = await this.jobsService.findById(jobId);

    if (hasValue(job.schoolId) && job.school?.verifiedAt == null) {
      throw new BadRequestException(
        "This job isn't accepting applications yet. Please check back later.",
      );
    }

    return job;
  }

  // The resume to use: an uploaded file always wins; otherwise the logged-in
  // candidate's primary profile resume when asked for (its stored file is
  // reused, not copied). Used by apply and by resume autofill (ResumeService).
  async resolveResume(
    contact: ContactEntity | null | undefined,
    resume: Express.Multer.File | undefined,
    useProfileResume: boolean | undefined,
  ): Promise<ApplicationFile | undefined> {
    if (resume != null || useProfileResume !== true) {
      return resume;
    }

    return this.contactDocumentsService.getPrimaryResume(
      this.requireContact(contact).contactId,
    );
  }

  private async resolveApplicationFiles(
    contact: ContactEntity | null | undefined,
    input: {
      resume?: Express.Multer.File;
      coverLetter?: Express.Multer.File;
      useProfileResume?: boolean;
      coverLetterDocumentId?: string;
    },
  ) {
    const resume = await this.resolveResume(
      contact,
      input.resume,
      input.useProfileResume,
    );

    let coverLetter: ApplicationFile | undefined = input.coverLetter;

    if (coverLetter == null && hasValue(input.coverLetterDocumentId)) {
      coverLetter = await this.contactDocumentsService.getCoverLetter(
        this.requireContact(contact).contactId,
        input.coverLetterDocumentId,
      );
    }

    return { resume, coverLetter };
  }

  // Applications not linked to the candidate (another candidate's, or a
  // guest's) can't be updated by them.
  private assertOwner(
    application: JobApplicationEntity,
    contact: ContactEntity,
  ) {
    if (application.contactId !== contact.contactId) {
      throw new ForbiddenException('You can only update your own applications');
    }
  }

  private async findWithAttachmentsOrFail(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findByIdWithAttachments(
        jobApplicationId,
      );

    if (jobApplication == null) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  private requireContact(contact: ContactEntity | null | undefined) {
    if (contact == null) {
      throw new UnauthorizedException(
        'Log in to use documents from your profile',
      );
    }

    return contact;
  }

  // Uploads (or reuses) the given resume/cover letter, replacing any existing
  // one, and links the created attachments onto the entity (unsaved).
  private async attachFiles(
    jobApplication: JobApplicationEntity,
    resume?: ApplicationFile,
    coverLetter?: ApplicationFile,
  ) {
    if (resume != null) {
      jobApplication.resumeId = await this.replaceAttachment(
        jobApplication.jobApplicationId,
        jobApplication.resumeId,
        resume,
        FileUploadFolderEnum.RESUMES,
      );
    }

    if (coverLetter != null) {
      jobApplication.coverLetterId = await this.replaceAttachment(
        jobApplication.jobApplicationId,
        jobApplication.coverLetterId,
        coverLetter,
        FileUploadFolderEnum.COVER_LETTERS,
      );
    }
  }

  // The current attachment is only soft deleted once the new upload has
  // succeeded, so a failed upload keeps the existing file.
  private async replaceAttachment(
    jobApplicationId: string,
    currentAttachmentId: string | null,
    file: ApplicationFile,
    folder: FileUploadFolderEnum,
  ) {
    const newAttachmentId = await this.uploadAttachment(
      jobApplicationId,
      file,
      folder,
    );

    if (!hasValue(newAttachmentId)) {
      return currentAttachmentId;
    }

    if (hasValue(currentAttachmentId)) {
      await this.jobAttachmentsService.softDelete(currentAttachmentId);
    }

    return newAttachmentId;
  }

  // Uploads the update's resume / cover letter as new attachments. One whose
  // upload stored no file is left out, so the current one is kept.
  private async uploadDraftAttachments(
    jobApplicationId: string,
    files: { resume?: ApplicationFile; coverLetter?: ApplicationFile },
  ): Promise<DraftUpdateAttachments> {
    const attachments: DraftUpdateAttachments = {};

    if (files.resume != null) {
      const resumeId = await this.uploadAttachment(
        jobApplicationId,
        files.resume,
        FileUploadFolderEnum.RESUMES,
      );
      if (resumeId != null) {
        attachments.resumeId = resumeId;
      }
    }

    if (files.coverLetter != null) {
      const coverLetterId = await this.uploadAttachment(
        jobApplicationId,
        files.coverLetter,
        FileUploadFolderEnum.COVER_LETTERS,
      );
      if (coverLetterId != null) {
        attachments.coverLetterId = coverLetterId;
      }
    }

    return attachments;
  }

  // Soft deletes attachments an update no longer uses: the ones it replaced,
  // or the ones it uploaded when it was rejected. Best effort, so a failure
  // here never fails a request whose outcome is already decided.
  private async discardAttachments(attachmentIds: string[]) {
    for (const attachmentId of attachmentIds) {
      await this.jobAttachmentsService
        .softDelete(attachmentId)
        .catch((error: unknown) => {
          this.logger.warn(
            `Failed to discard attachment ${attachmentId}: ${error instanceof Error ? error.message : String(error)}`,
          );
        });
    }
  }

  private async uploadAttachment(
    jobApplicationId: string,
    file: ApplicationFile,
    folder: FileUploadFolderEnum,
  ) {
    const metadata =
      'buffer' in file
        ? await this.fileUploadService.upload(file, folder)
        : file;

    if (!hasValue(metadata.fileUrl)) {
      return null;
    }

    const attachment = await this.jobAttachmentsService.create({
      jobApplicationId,
      ...toJobAttachmentFile(metadata),
      status: ResumeParseStatusEnum.UPLOADED,
    });

    return attachment.jobAttachmentId;
  }

  // Guests can't apply under an email any account has verified: its owner
  // has to log in to apply with it.
  async checkNotVerifiedAccountEmail(email: string | null | undefined) {
    if (email == null || email === '') {
      return;
    }

    if (await this.contactsService.existsVerifiedAccountByEmail(email)) {
      throw new ConflictException(
        'An account with this email already exists. Please log in to apply.',
      );
    }
  }

  // Soft deletes a draft and its attachments, e.g. a public resume upload
  // rejected after parsing. Storage cleanup is best effort, as in
  // replaceDuplicatesAndUpdateCandidateFields.
  async discard(jobApplicationId: string) {
    const removedAttachmentUrls =
      await this.jobApplicationRepository.removeWithAttachments(
        jobApplicationId,
      );

    if (removedAttachmentUrls.length === 0) {
      return;
    }

    await this.fileUploadService
      .deleteMany(removedAttachmentUrls)
      .catch((error) => {
        this.logger.warn(
          `Failed to delete discarded job application files: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
  }

  private async checkForConflict(input: JobApplicationConflictInput) {
    const jobApplication =
      await this.jobApplicationRepository.findConflicting(input);

    if (jobApplication != null) {
      throw new ConflictException('Job application already exists');
    }
  }

  private async verifyApplicationToken(
    jobApplication: JobApplicationEntity,
    token: string,
  ) {
    try {
      const { id } =
        await this.jwtService.verifyAsync<JobApplicationTokenPayload>(token, {
          secret: env.JWT_ACCESS_SECRET,
        });

      if (jobApplication.jobApplicationId !== id) {
        throw new Error();
      }
    } catch {
      throw new UnauthorizedException('Not authorized');
    }
  }
}
