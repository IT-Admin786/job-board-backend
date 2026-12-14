import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactsService } from '@/auth/contacts/service';
import { ContactUpdate } from '@/auth/contacts/type';
import { LanguagesService } from '@/common/languages/service';
import { ResumeUploadPublicResponseDto } from '@/job/job-application/dto';
import {
  NormalizedResumeData,
  NormalizedWorkExperienceEntry,
} from '@/job/job-application/schemas';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import {
  AffindaParseError,
  AffindaResumeParserService,
} from '@/job/job-application/service/resume/affinda-resume-parser.service';
import {
  ApplicationFile,
  ResumeUploadResult,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import {
  getApplicationToken,
  normalizeAffindaResumeData,
  toResumeUploadResponseDto,
} from '@/job/job-application/utils';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { toJobAttachmentFile } from '@/job/job-attachments/utils';
import { ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules';
import { FileUploadFolderEnum } from '@/shared/types';
import { hasValue, safeDateFormat, safeDateParse } from '@/shared/utils';

// Folder resumes are stored under, for whichever FileStorageProvider is
// currently configured (see FileUploadModule/env.FILE_UPLOAD_PROVIDER) —
// resumes use the app's one shared storage mechanism, not a storage
// implementation of their own.

// Avoids importing JobAttachmentEntity/ContactEmploymentHistoryEntity/
// ContactLanguageEntity directly in this service, which must depend only on
// services — types are read off the owning service's own method signatures
// instead.
type UploadedAttachment = Awaited<ReturnType<JobAttachmentsService['create']>>;
type NewEmploymentHistoryRecord = Parameters<
  ContactEmploymentHistoriesService['bulkCreateRecords']
>[0][number];
type NewContactLanguageRecord = Parameters<
  ContactLanguagesService['bulkCreateRecords']
>[0][number];

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);

  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobAttachmentsService: JobAttachmentsService,
    private readonly contactsService: ContactsService,
    private readonly contactAddressesService: ContactAddressesService,
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
    private readonly contactLanguagesService: ContactLanguagesService,
    private readonly languagesService: LanguagesService,
    private readonly fileUploadService: FileUploadService,
    private readonly affindaResumeParser: AffindaResumeParserService,
    private readonly jwtService: JwtService,
  ) {}

  async uploadAndParsePublic(
    jobId: string,
    file: ApplicationFile,
  ): Promise<ResumeUploadPublicResponseDto> {
    const {
      contactId: _contactId,
      contactSyncNote: _contactSyncNote,
      ...result
    } = toResumeUploadResponseDto(await this.uploadAndParse(jobId, file));
    const application = await this.jobApplicationsService.findById(
      result.applicationId,
    );
    return {
      ...result,
      token: await getApplicationToken(this.jwtService, application),
    };
  }

  /**
   * jobId must reference an existing job (404 otherwise); a new
   * JobApplication is created for it, and the successfully parsed candidate
   * data — the only source of candidate information, since the request
   * carries none — is persisted onto it. An earlier application for the
   * same job with the same parsed email or phone is replaced by the new one
   * (see JobApplicationsService.replaceDuplicatesAndUpdateCandidateFields).
   */
  // sessionContactId: the logged-in candidate. Their identity always wins
  // over the email extracted from the resume, and links the application
  // from the start (so it stays linked even if parsing fails).
  async uploadAndParse(
    jobId: string,
    file: ApplicationFile,
    sessionContactId?: string,
  ): Promise<ResumeUploadResult> {
    const jobApplication = await this.jobApplicationsService.create(
      jobId,
      sessionContactId,
    );
    const jobApplicationId = jobApplication.jobApplicationId;

    // A profile resume reuses its stored file's fields as-is and isn't
    // parsed - the logged-in candidate's profile already holds their data.
    if (!('buffer' in file)) {
      const attachment = await this.jobAttachmentsService.create({
        jobApplicationId,
        ...toJobAttachmentFile(file),
        status: ResumeParseStatusEnum.UPLOADED,
      });
      await this.jobApplicationsService.setResume(
        jobApplicationId,
        attachment.jobAttachmentId,
      );

      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.UPLOADED,
        null,
        null,
        sessionContactId ?? null,
        null,
      );
    }

    const metadata = await this.fileUploadService.upload(
      file,
      FileUploadFolderEnum.RESUMES,
    );

    const attachment = await this.jobAttachmentsService.create({
      jobApplicationId,
      ...toJobAttachmentFile(metadata),
      status: ResumeParseStatusEnum.PARSE_PENDING,
    });
    // The draft's current resume, kept when a later update sends no file.
    await this.jobApplicationsService.setResume(
      jobApplicationId,
      attachment.jobAttachmentId,
    );

    return this.parseAndPersist(
      jobApplicationId,
      jobId,
      attachment,
      file.buffer,
      metadata.fileName,
      sessionContactId,
    );
  }

  // ====== Helper functions ======

  private async parseAndPersist(
    jobApplicationId: string,
    jobId: string,
    attachment: UploadedAttachment,
    buffer: Buffer,
    fileName: string,
    sessionContactId?: string,
  ): Promise<ResumeUploadResult> {
    const parseAttempts = attachment.parseAttempts + 1;

    try {
      const raw = await this.affindaResumeParser.parse(buffer, fileName);
      const candidate: NormalizedResumeData = normalizeAffindaResumeData(raw);

      // A guest can't apply with an email an account has verified.
      // A logged-in candidate is linked by session, never by the resume's
      // email.
      if (sessionContactId === undefined) {
        await this.rejectVerifiedAccount(jobApplicationId, candidate.email);
      }
      const parsedAt = new Date();

      await this.jobAttachmentsService.updateParseResult(
        attachment.jobAttachmentId,
        {
          status: ResumeParseStatusEnum.PARSED,
          parsedAt,
          parsedData: candidate,
          parseError: null,
          parseAttempts,
        },
      );

      const {
        contactId,
        note: contactSyncNote,
        isNewContact,
      } = await this.syncContact(candidate, sessionContactId);

      try {
        await this.applyCandidateFields(
          jobApplicationId,
          jobId,
          contactId,
          candidate,
        );
      } catch (error) {
        // A brand-new applicant Contact was just inserted specifically to
        // be linked to this application — if linking it now fails, don't
        // leave that Contact orphaned (created, but never referenced by
        // any job_applications row). An existing, previously-matched
        // Contact is never touched here, since it wasn't created by this
        // request.
        if (isNewContact && hasValue(contactId)) {
          await this.contactsService.remove(contactId).catch((removeError) => {
            this.logger.warn(
              `Failed to roll back orphaned applicant contact ${contactId}: ${removeError instanceof Error ? removeError.message : String(removeError)}`,
            );
          });
        }
        throw error;
      }

      if (hasValue(contactId)) {
        await this.syncContactChildRecords(contactId, candidate);
      }

      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.PARSED,
        parsedAt,
        candidate,
        contactId,
        contactSyncNote,
      );
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }

      const message =
        error instanceof Error ? error.message : 'Resume parsing failed.';
      // Keep the internal reason code (e.g. "network_error", "timeout")
      // alongside the safe message so a parse_failed row is self-diagnosing
      // without needing to reproduce the failure — never a raw stack trace
      // or upstream response body.
      const reason =
        error instanceof AffindaParseError ? error.reason : 'unknown_error';
      const parseError = `[${reason}] ${message}`;

      this.logger.warn(
        `Resume parsing failed for attachment ${attachment.jobAttachmentId}: ${parseError}`,
      );

      await this.jobAttachmentsService.updateParseResult(
        attachment.jobAttachmentId,
        {
          status: ResumeParseStatusEnum.PARSE_FAILED,
          parsedAt: null,
          parsedData: null,
          parseError,
          parseAttempts,
        },
      );

      // Upload/storage already succeeded — per JBB-46, a parsing failure
      // must not delete the resume or fail the whole request. The client
      // sees resume.status = parse_failed and can re-upload if needed.
      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.PARSE_FAILED,
        null,
        null,
        sessionContactId ?? null,
        null,
      );
    }
  }

  // The resume's email is verified on an account, whose owner has to log in
  // to apply: the draft created for this upload and its file are discarded.
  private async rejectVerifiedAccount(
    jobApplicationId: string,
    email: string | null,
  ) {
    try {
      await this.jobApplicationsService.checkNotVerifiedAccountEmail(email);
    } catch (error) {
      await this.jobApplicationsService
        .discard(jobApplicationId)
        .catch((discardError) => {
          this.logger.warn(
            `Failed to discard rejected application ${jobApplicationId}: ...`,
            discardError,
          );
        });
      throw error;
    }
  }

  /**
   * Finds the Contact matching the parsed email (the only reliable
   * candidate identifier this API has — there's no logged-in session) and
   * enriches it with fields Affinda actually extracted. When no match
   * exists and the resume qualifies (see canCreateContact — name + email
   * present), creates a new applicant Contact via
   * ContactsService.createApplicantContact instead. A resume missing a
   * first name never creates a Contact, and creation failures (e.g. a
   * mobile-number conflict with an unrelated contact) are non-fatal —
   * either way the reason is surfaced via ResumeUploadResult.contactSyncNote
   * rather than silently dropped.
   */
  private async syncContact(
    data: NormalizedResumeData,
    sessionContactId?: string,
  ): Promise<{
    contactId: string | null;
    note: string | null;
    isNewContact: boolean;
  }> {
    // A logged-in candidate is enriched like an email-matched contact, but
    // the resume's email is never used to pick a (possibly different) one.
    if (hasValue(sessionContactId)) {
      return this.enrichContact(sessionContactId, data);
    }

    if (!hasValue(data.email)) {
      return {
        contactId: null,
        note: 'No email was extracted from the resume, so no contact could be matched or linked.',
        isNewContact: false,
      };
    }

    const contact = await this.contactsService.findByEmail(data.email);
    if (contact == null) {
      if (!this.canCreateContact(data)) {
        return {
          contactId: null,
          note:
            'No existing contact matches the extracted email, and the resume is missing a first name, so a new ' +
            'contact was not created. The job application was saved without a linked contact.',
          isNewContact: false,
        };
      }

      try {
        const newContact = await this.contactsService.createApplicantContact({
          firstName: data.firstName as string,
          lastName: data.lastName,
          email: data.email,
          mobile: data.phone ?? undefined,
          alternateMobile: data.alternatePhone ?? undefined,
          linkedinUrl: data.linkedinUrl ?? undefined,
          dob: safeDateFormat(safeDateParse(data.dob)) ?? undefined,
        });

        await this.syncAddress(newContact.contactId, data);

        return {
          contactId: newContact.contactId,
          note: null,
          isNewContact: true,
        };
      } catch (error) {
        // e.g. this resume's mobile/alternate mobile collides with a
        // different existing contact's — must not fail an otherwise
        // successful resume upload over a new-contact creation conflict.
        this.logger.warn(
          `Applicant contact creation failed for ${data.email}: ${error instanceof Error ? error.message : String(error)}`,
        );
        return {
          contactId: null,
          note:
            'This resume qualifies for a new contact (name + email present), but creating it failed — ' +
            'the job application was saved without a linked contact.',
          isNewContact: false,
        };
      }
    }

    return this.enrichContact(contact.contactId, data);
  }

  // Fills an existing contact's fields that the resume provides.
  private async enrichContact(
    contactId: string,
    data: NormalizedResumeData,
  ): Promise<{
    contactId: string;
    note: null;
    isNewContact: false;
  }> {
    const fields: ContactUpdate = {};

    if (hasValue(data.firstName)) {
      fields.firstName = data.firstName;
    }
    if (hasValue(data.lastName)) {
      fields.lastName = data.lastName;
    }
    if (hasValue(data.linkedinUrl)) {
      fields.linkedinUrl = data.linkedinUrl;
    }

    const dob = safeDateFormat(safeDateParse(data.dob));
    if (hasValue(dob)) {
      fields.dob = dob;
    }

    try {
      await this.contactsService.updateCandidateFields(contactId, fields);
    } catch (error) {
      // mobile/alternateMobile are unique across all contacts — a resume
      // phone number colliding with a different contact's number must not
      // fail an otherwise-successful resume upload.
      this.logger.warn(
        `Contact enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    await this.syncAddress(contactId, data);

    return { contactId: contactId, note: null, isNewContact: false };
  }

  // Best-effort — never fails an otherwise-successful resume upload. See
  // ContactAddressesService.syncResumeAddress for why this only ever
  // updates an address that already exists.
  private async syncAddress(
    contactId: string,
    data: NormalizedResumeData,
  ): Promise<void> {
    try {
      await this.contactAddressesService.syncResumeAddress(contactId, {
        city: data.city,
        state: data.state,
        country: data.country,
        postalCode: data.postalCode,
      });
    } catch (error) {
      this.logger.warn(
        `Address enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // A resume qualifies for new-contact creation when it has a name and an
  // email — primary phone is optional and is never required, never
  // substituted with alternatePhone, and never fabricated.
  private canCreateContact(data: NormalizedResumeData): boolean {
    return Boolean(data.firstName?.trim()) && Boolean(data.email?.trim());
  }

  /**
   * Adds new employment-history and language rows for the matched contact
   * from parser-confirmed data only — never deletes or replaces existing
   * rows, only appends rows not already present for this contact, so prior
   * profile data (including from an earlier resume upload) is preserved.
   * Best-effort per row: one failing/duplicate row must not lose the rest,
   * matching how the flat Contact-field sync above is already non-fatal.
   */
  private async syncContactChildRecords(
    contactId: string,
    data: NormalizedResumeData,
  ): Promise<void> {
    await this.syncEmploymentHistories(contactId, data.workExperience);
    await this.syncLanguages(contactId, data.languages);
  }

  // contact_employment_histories has no unique constraint of its own, so
  // duplicate prevention on re-upload is done here: skip an entry that
  // matches an existing row's employer/title/start-date. Every qualifying
  // entry is inserted in a single bulk statement (see
  // ContactEmploymentHistoriesService.bulkCreateRecords) rather than one
  // INSERT per entry.
  private async syncEmploymentHistories(
    contactId: string,
    entries: NormalizedWorkExperienceEntry[],
  ): Promise<void> {
    if (entries.length === 0) {
      return;
    }

    const existing =
      await this.contactEmploymentHistoriesService.findAllForContact(contactId);
    const existingKeys = new Set(
      existing.map((row) =>
        this.employmentHistoryKey(row.employerName, row.title, row.fromDate),
      ),
    );

    const newRecords: NewEmploymentHistoryRecord[] = [];
    const seenKeys = new Set<string>();

    for (const entry of entries) {
      // school_name/title/from_date are NOT NULL on this table and Affinda
      // does not always return all three for a given entry — skip rather
      // than fabricate a value for a required column.
      if (
        !hasValue(entry.organization) ||
        !hasValue(entry.jobTitle) ||
        !hasValue(entry.startDate)
      ) {
        continue;
      }

      const fromDate = safeDateParse(entry.startDate);
      if (fromDate == null) {
        continue;
      }

      const key = this.employmentHistoryKey(
        entry.organization,
        entry.jobTitle,
        fromDate,
      );
      // Also de-dupes against another entry earlier in this same resume
      // that resolves to the same key — the bulk insert below has no
      // unique constraint to fall back on for that.
      if (existingKeys.has(key) || seenKeys.has(key)) {
        continue;
      }
      seenKeys.add(key);

      newRecords.push({
        contactId,
        schoolName: entry.organization,
        title: entry.jobTitle,
        employerName: entry.organization,
        fromDate,
        toDate: safeDateParse(entry.endDate),
        currentlyWorking: entry.isCurrent,
      });
    }

    if (newRecords.length === 0) {
      return;
    }

    try {
      await this.contactEmploymentHistoriesService.bulkCreateRecords(
        newRecords,
      );
    } catch (error) {
      this.logger.warn(
        `Employment history enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private employmentHistoryKey(
    employerName: string | null,
    title: string,
    fromDate: Date | string,
  ): string {
    return `${(employerName ?? '').toLowerCase()}|${title.toLowerCase()}|${safeDateFormat(fromDate)}`;
  }

  // contact_languages enforces UNIQUE(contact_id, language_name) at the DB
  // level, but names are resolved to canonical LanguageEntity rows first
  // (see LanguagesService.findOrCreateManyByNames), so duplicate prevention
  // here compares by the resolved language_id rather than raw parsed text.
  // Every name is resolved and every new row inserted in bulk (see
  // LanguagesService.findOrCreateManyByNames and
  // ContactLanguagesService.bulkCreateRecords) instead of one query per
  // language.
  private async syncLanguages(
    contactId: string,
    languageNames: string[],
  ): Promise<void> {
    if (languageNames.length === 0) {
      return;
    }

    const [existing, languages] = await Promise.all([
      this.contactLanguagesService.findAllForContact(contactId),
      this.languagesService.findOrCreateManyByNames(languageNames),
    ]);
    const existingLanguageIds = new Set(existing.map((row) => row.languageId));

    const newRecords: NewContactLanguageRecord[] = [];
    const seenLanguageIds = new Set<string>();

    for (const language of languages) {
      if (
        existingLanguageIds.has(language.languageId) ||
        seenLanguageIds.has(language.languageId)
      ) {
        continue;
      }
      seenLanguageIds.add(language.languageId);

      newRecords.push({
        contactId,
        languageId: language.languageId,
        languageName: language.name,
      });
    }

    if (newRecords.length === 0) {
      return;
    }

    try {
      await this.contactLanguagesService.bulkCreateRecords(newRecords);
    } catch (error) {
      this.logger.warn(
        `Language enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async applyCandidateFields(
    jobApplicationId: string,
    jobId: string,
    contactId: string | null,
    data: NormalizedResumeData,
  ): Promise<void> {
    // Only the text fields the resume actually provides.
    const fields: UpdateCandidateFieldsInput = Object.fromEntries(
      Object.entries({
        contactId,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        email: data.email,
        primaryMobile: data.phone,
        alternateMobile: data.alternatePhone,
        linkedinUrl: data.linkedinUrl,
        city: data.city,
        state: data.state,
        country: data.country,
        postalCode: data.postalCode,
      }).filter(([, value]) => hasValue(value)),
    );

    if (data.yearsOfExperience !== null) {
      fields.yearsOfExperience = String(data.yearsOfExperience);
    }

    const dob = safeDateParse(data.dob);
    if (dob != null) {
      fields.dob = dob;
    }

    this.logExtractionStatus(fields, data);

    if (Object.keys(fields).length === 0) {
      return;
    }

    await this.jobApplicationsService.replaceDuplicatesAndUpdateCandidateFields(
      jobApplicationId,
      jobId,
      fields,
    );
  }

  // Field names and extraction status only — never resume contents, PII
  // values, or the raw parser response.
  private logExtractionStatus(
    fields: UpdateCandidateFieldsInput,
    data: NormalizedResumeData,
  ): void {
    const status = (key: keyof UpdateCandidateFieldsInput) =>
      fields[key] !== undefined ? 'extracted' : 'missing';

    this.logger.debug(
      `Affinda parsing completed: contact=${status('contactId')} firstName=${status('firstName')} ` +
        `lastName=${status('lastName')} email=${status('email')} phone=${status('primaryMobile')} ` +
        `alternatePhone=${status('alternateMobile')} linkedinUrl=${status('linkedinUrl')} dob=${status('dob')} ` +
        `city=${status('city')} state=${status('state')} country=${status('country')} postalCode=${status('postalCode')} ` +
        `yearsOfExperience=${status('yearsOfExperience')} skills=${data.skills.length} ` +
        `education=${data.education.length} workExperience=${data.workExperience.length}`,
    );
  }

  private buildResult(
    jobApplicationId: string,
    attachment: UploadedAttachment,
    status: ResumeParseStatusEnum,
    parsedAt: Date | null,
    candidate: NormalizedResumeData | null,
    contactId: string | null,
    contactSyncNote: string | null,
  ): ResumeUploadResult {
    return {
      jobApplicationId,
      jobAttachmentId: attachment.jobAttachmentId,
      fileName: attachment.name,
      mimeType: attachment.mimeType ?? '',
      size: attachment.size ?? 0,
      status,
      parsedAt,
      candidate,
      contactId,
      contactSyncNote,
    };
  }
}
