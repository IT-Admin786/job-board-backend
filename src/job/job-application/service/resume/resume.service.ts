import { Injectable, Logger } from '@nestjs/common';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactsService } from '@/auth/contacts/service';
import { UpdateContactRepoDto } from '@/auth/contacts/type';
import { LanguagesService } from '@/common/languages/service';
import { JobAttachmentsService } from '@/job/job-application/job-attachments/service';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import { ResumeFileValidatorService } from '@/job/job-application/service/resume-file-validator.service';
import {
  AffindaParseError,
  AffindaResumeParserService,
} from '@/job/job-application/service/resume/affinda-resume-parser.service';
import { ResumeNormalizerService } from '@/job/job-application/service/resume/resume-normalizer.service';
import { ResumeStorageService } from '@/job/job-application/service/resume/resume-storage.service';
import {
  NormalizedResumeData,
  NormalizedWorkExperienceEntry,
  ResumeUploadResult,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { ResumeParseStatusEnum } from '@/job/types';

// Avoids importing JobAttachmentEntity directly in this service, which must
// depend only on services (see JobAttachmentsService.create()'s return type).
type UploadedAttachment = Awaited<ReturnType<JobAttachmentsService['create']>>;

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
    private readonly fileValidator: ResumeFileValidatorService,
    private readonly storage: ResumeStorageService,
    private readonly affindaResumeParser: AffindaResumeParserService,
    private readonly normalizer: ResumeNormalizerService,
  ) {}

  /**
   * jobId must reference an existing job (404 otherwise); a new
   * JobApplication is created for it, and the successfully parsed candidate
   * data — the only source of candidate information, since the request
   * carries none — is persisted onto it.
   */
  async uploadAndParse(
    jobId: string,
    file: Express.Multer.File | undefined,
  ): Promise<ResumeUploadResult> {
    const jobApplication = await this.jobApplicationsService.create(jobId);
    const jobApplicationId = jobApplication.jobApplicationId;

    const { fileName } = this.fileValidator.validate(file);
    const uploadedFile = file as Express.Multer.File;

    const { storageKey } = await this.storage.save(uploadedFile, fileName);

    const attachment = await this.jobAttachmentsService.create({
      jobApplicationId,
      name: fileName,
      attachmentUrl: storageKey,
      mimeType: uploadedFile.mimetype,
      size: uploadedFile.size,
      status: ResumeParseStatusEnum.PARSE_PENDING,
    });

    return this.parseAndPersist(
      jobApplicationId,
      attachment,
      uploadedFile.buffer,
      fileName,
    );
  }

  // ====== Helper functions ======

  private async parseAndPersist(
    jobApplicationId: string,
    attachment: UploadedAttachment,
    buffer: Buffer,
    fileName: string,
  ): Promise<ResumeUploadResult> {
    const parseAttempts = attachment.parseAttempts + 1;

    try {
      const raw = await this.affindaResumeParser.parse(buffer, fileName);
      const candidate = this.normalizer.normalize(raw);
      const parsedAt = new Date();

      await this.jobAttachmentsService.updateParseResult(
        attachment.jobAttachmentId,
        {
          status: ResumeParseStatusEnum.PARSED,
          parsedAt,
          // TypeORM's QueryDeepPartialEntity maps a jsonb column's
          // Record<string, unknown> type into a shape that plain `unknown`
          // values can never satisfy structurally, regardless of the actual
          // object's shape — this cast targets that exact computed type,
          // read off JobAttachmentsService rather than importing the entity
          // or typeorm's QueryDeepPartialEntity directly (see UploadedAttachment).
          parsedData: candidate as unknown as Parameters<
            JobAttachmentsService['updateParseResult']
          >[1]['parsedData'],
          parseError: null,
          parseAttempts,
        },
      );

      const {
        contactId,
        note: contactSyncNote,
        isNewContact,
      } = await this.syncContact(candidate);

      try {
        await this.applyCandidateFields(jobApplicationId, contactId, candidate);
      } catch (error) {
        // A brand-new applicant Contact was just inserted specifically to
        // be linked to this application — if linking it now fails, don't
        // leave that Contact orphaned (created, but never referenced by
        // any job_applications row). An existing, previously-matched
        // Contact is never touched here, since it wasn't created by this
        // request.
        if (isNewContact && contactId) {
          await this.contactsService.remove(contactId).catch((removeError) => {
            this.logger.warn(
              `Failed to roll back orphaned applicant contact ${contactId}: ${removeError instanceof Error ? removeError.message : String(removeError)}`,
            );
          });
        }
        throw error;
      }

      if (contactId) {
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
        null,
        null,
      );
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
  private async syncContact(data: NormalizedResumeData): Promise<{
    contactId: string | null;
    note: string | null;
    isNewContact: boolean;
  }> {
    if (!data.email) {
      return {
        contactId: null,
        note: 'No email was extracted from the resume, so no contact could be matched or linked.',
        isNewContact: false,
      };
    }

    const contact = await this.contactsService.findByEmail(data.email);
    if (!contact) {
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
          dob: this.parseDob(data.dob) ?? undefined,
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

    const fields: UpdateContactRepoDto = {};

    if (data.firstName) fields.firstName = data.firstName;
    if (data.lastName) fields.lastName = data.lastName;
    if (data.phone) fields.mobile = data.phone;
    if (data.alternatePhone) fields.alternateMobile = data.alternatePhone;
    if (data.linkedinUrl) fields.linkedinUrl = data.linkedinUrl;

    const dob = this.parseDob(data.dob);
    if (dob) fields.dob = dob;

    try {
      await this.contactsService.updateCandidateFields(
        contact.contactId,
        fields,
      );
    } catch (error) {
      // mobile/alternateMobile are unique across all contacts — a resume
      // phone number colliding with a different contact's number must not
      // fail an otherwise-successful resume upload.
      this.logger.warn(
        `Contact enrichment failed for contact ${contact.contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    await this.syncAddress(contact.contactId, data);

    return { contactId: contact.contactId, note: null, isNewContact: false };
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
  // matches an existing row's employer/title/start-date.
  private async syncEmploymentHistories(
    contactId: string,
    entries: NormalizedWorkExperienceEntry[],
  ): Promise<void> {
    if (entries.length === 0) return;

    const existing =
      await this.contactEmploymentHistoriesService.findAllForContact(contactId);
    const existingKeys = new Set(
      existing.map((row) =>
        this.employmentHistoryKey(row.employerName, row.title, row.fromDate),
      ),
    );

    for (const entry of entries) {
      // school_name/title/from_date are NOT NULL on this table and Affinda
      // does not always return all three for a given entry — skip rather
      // than fabricate a value for a required column.
      if (!entry.organization || !entry.jobTitle || !entry.startDate) {
        continue;
      }

      const fromDate = this.parseDob(entry.startDate);
      if (!fromDate) continue;

      const key = this.employmentHistoryKey(
        entry.organization,
        entry.jobTitle,
        fromDate,
      );
      if (existingKeys.has(key)) continue;

      try {
        await this.contactEmploymentHistoriesService.createRecord({
          contactId,
          schoolName: entry.organization,
          title: entry.jobTitle,
          employerName: entry.organization,
          fromDate,
          toDate: this.parseDob(entry.endDate),
          currentlyWorking: entry.isCurrent,
        });
        existingKeys.add(key);
      } catch (error) {
        this.logger.warn(
          `Employment history enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  private employmentHistoryKey(
    employerName: string | null,
    title: string,
    fromDate: Date | string,
  ): string {
    return `${(employerName ?? '').toLowerCase()}|${title.toLowerCase()}|${this.toDateKey(fromDate)}`;
  }

  // contact_languages enforces UNIQUE(contact_id, language_name) at the DB
  // level, but names are resolved to a canonical LanguageEntity first (see
  // LanguagesService.findOrCreateByName), so duplicate prevention here
  // compares by the resolved language_id rather than raw parsed text.
  private async syncLanguages(
    contactId: string,
    languageNames: string[],
  ): Promise<void> {
    if (languageNames.length === 0) return;

    const existing =
      await this.contactLanguagesService.findAllForContact(contactId);
    const existingLanguageIds = new Set(existing.map((row) => row.languageId));

    for (const name of languageNames) {
      try {
        const language = await this.languagesService.findOrCreateByName(name);
        if (existingLanguageIds.has(language.languageId)) continue;

        await this.contactLanguagesService.createRecord({
          contactId,
          languageId: language.languageId,
          languageName: language.name,
        });
        existingLanguageIds.add(language.languageId);
      } catch (error) {
        this.logger.warn(
          `Language enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  // TypeORM's `date` columns may come back from the driver as either a
  // 'YYYY-MM-DD' string or a Date, depending on the query path — normalize
  // both to a plain date string for comparison.
  private toDateKey(value: Date | string): string {
    return (value instanceof Date ? value.toISOString() : value).slice(0, 10);
  }

  private async applyCandidateFields(
    jobApplicationId: string,
    contactId: string | null,
    data: NormalizedResumeData,
  ): Promise<void> {
    const fields: UpdateCandidateFieldsInput = {};

    if (contactId) fields.contactId = contactId;
    if (data.firstName) fields.firstName = data.firstName;
    if (data.middleName) fields.middleName = data.middleName;
    if (data.lastName) fields.lastName = data.lastName;
    if (data.email) fields.email = data.email;
    if (data.phone) fields.primaryMobile = data.phone;
    if (data.alternatePhone) fields.alternateMobile = data.alternatePhone;
    if (data.linkedinUrl) fields.linkedinUrl = data.linkedinUrl;
    if (data.city) fields.city = data.city;
    if (data.state) fields.state = data.state;
    if (data.country) fields.country = data.country;
    if (data.postalCode) fields.postalCode = data.postalCode;
    if (data.yearsOfExperience !== null) {
      fields.yearsOfExperience = data.yearsOfExperience;
    }

    const dob = this.parseDob(data.dob);
    if (dob) fields.dob = dob;

    this.logExtractionStatus(fields, data);

    if (Object.keys(fields).length === 0) return;

    await this.jobApplicationsService.updateCandidateFields(
      jobApplicationId,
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

  private parseDob(value: string | null): Date | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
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
