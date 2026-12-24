import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { LanguagesService } from '@/common/languages/service';
import { ResumeUploadPublicResponseDto } from '@/job/job-application/dto';
import { NormalizedResumeData } from '@/job/job-application/schemas';
import { JobApplicationContactSyncService } from '@/job/job-application/service/job-application-contact-sync.service';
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
  toApplicationEducations,
  toApplicationEmploymentHistories,
  toResumeUploadResponseDto,
} from '@/job/job-application/utils';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { toJobAttachmentFile } from '@/job/job-attachments/utils';
import { ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules/file-upload';
import { FileUploadFolderEnum } from '@/shared/types';
import { hasValue, safeDateParse } from '@/shared/utils';

// Folder resumes are stored under, for whichever FileStorageProvider is
// currently configured (see FileUploadModule/env.FILE_UPLOAD_PROVIDER) —
// resumes use the app's one shared storage mechanism, not a storage
// implementation of their own.

// Avoids importing JobAttachmentEntity/ContactLanguageEntity directly in this service, which must depend only on
// services — types are read off the owning service's own method signatures
// instead.
type UploadedAttachment = Awaited<
  ReturnType<JobApplicationsService['createResume']>
>;
type NewContactLanguageRecord = Parameters<
  ContactLanguagesService['bulkCreateRecords']
>[0][number];

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);

  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobAttachmentsService: JobAttachmentsService,
    private readonly contactSyncService: JobApplicationContactSyncService,
    private readonly contactLanguagesService: ContactLanguagesService,
    private readonly languagesService: LanguagesService,
    private readonly fileUploadService: FileUploadService,
    private readonly affindaResumeParser: AffindaResumeParserService,
    private readonly jwtService: JwtService,
  ) {}

  // Guest upload: once the resume is parsed onto the application, the
  // application is linked to the contact with its email, or one is created
  // from it (see JobApplicationContactSyncService.createOrSyncContact), and
  // that contact gets the resume's languages.
  async uploadAndParsePublic(
    jobId: string,
    file: ApplicationFile,
  ): Promise<ResumeUploadPublicResponseDto> {
    const result = await this.uploadAndParse(jobId, file);
    // Loaded after the parse, with the lists it saved.
    const application = await this.jobApplicationsService.findById(
      result.jobApplicationId,
    );

    if (result.candidate !== null) {
      const contactId =
        await this.contactSyncService.createOrSyncContact(application);

      if (contactId !== null) {
        await this.syncLanguages(contactId, result.candidate.languages);
      }
    }

    const { contactId: _contactId, ...response } =
      toResumeUploadResponseDto(result);

    return {
      ...response,
      token: await getApplicationToken(this.jwtService, application),
    };
  }

  // Logged-in upload: the application is the candidate's from the start.
  // Once the resume is parsed, the candidate's blanks are filled in from the
  // application in the background (see
  // JobApplicationContactSyncService.syncCandidate), and the resume's
  // languages are added. A profile resume isn't parsed, so nothing is
  // synced.
  async uploadAndParseCandidate(
    jobId: string,
    file: ApplicationFile,
    candidate: ContactEntity,
  ): Promise<ResumeUploadResult> {
    const result = await this.uploadAndParse(jobId, file, candidate.contactId);

    if (result.candidate !== null) {
      const application = await this.jobApplicationsService.findById(
        result.jobApplicationId,
      );

      await this.contactSyncService.syncCandidate(candidate, application);
      await this.syncLanguages(candidate.contactId, result.candidate.languages);
    }

    return result;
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
  private async uploadAndParse(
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
      const attachment = await this.jobApplicationsService.createResume({
        jobApplicationId,
        ...toJobAttachmentFile(file),
        status: ResumeParseStatusEnum.UPLOADED,
      });

      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.UPLOADED,
        null,
        null,
        sessionContactId ?? null,
      );
    }

    const metadata = await this.fileUploadService.upload(
      file,
      FileUploadFolderEnum.RESUMES,
    );

    // The draft's current resume, kept when a later update sends no file.
    const attachment = await this.jobApplicationsService.createResume({
      jobApplicationId,
      ...toJobAttachmentFile(metadata),
      status: ResumeParseStatusEnum.PARSE_PENDING,
    });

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

      await this.applyCandidateFields(jobApplicationId, jobId, candidate);

      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.PARSED,
        parsedAt,
        candidate,
        sessionContactId ?? null,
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
      if (error instanceof ConflictException) {
        await this.jobApplicationsService
          .discard(jobApplicationId)
          .catch((discardError) => {
            this.logger.warn(
              `Failed to discard rejected application ${jobApplicationId}: ...`,
              discardError,
            );
          });
      }
      throw error;
    }
  }

  // contact_languages enforces UNIQUE(contact_id, language_name) at the DB
  // level, but names are resolved to canonical LanguageEntity rows first
  // (see LanguagesService.findOrCreateManyByNames), so duplicate prevention
  // here compares by the resolved language_id rather than raw parsed text.
  // Every name is resolved and every new row inserted in bulk (see
  // LanguagesService.findOrCreateManyByNames and
  // ContactLanguagesService.bulkCreateRecords) instead of one query per
  // language.
  // Best effort: runs after the application is saved, so a failure is
  // logged and never fails the upload.
  private async syncLanguages(
    contactId: string,
    languageNames: string[],
  ): Promise<void> {
    if (languageNames.length === 0) {
      return;
    }

    try {
      const [existing, languages] = await Promise.all([
        this.contactLanguagesService.findAllForContact(contactId),
        this.languagesService.findOrCreateManyByNames(languageNames),
      ]);
      const existingLanguageIds = new Set(
        existing.map((row) => row.languageId),
      );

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

      if (newRecords.length > 0) {
        await this.contactLanguagesService.bulkCreateRecords(newRecords);
      }
    } catch (error) {
      this.logger.warn(
        `Language enrichment failed for contact ${contactId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // Writes the parsed fields, employment histories and educations onto the
  // application. The lists are what the contact sync copies to the contact.
  private async applyCandidateFields(
    jobApplicationId: string,
    jobId: string,
    data: NormalizedResumeData,
  ): Promise<void> {
    // Only the text fields the resume actually provides.
    const fields: UpdateCandidateFieldsInput = Object.fromEntries(
      Object.entries({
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

    const employmentHistories = toApplicationEmploymentHistories(
      data.workExperience,
    );
    if (employmentHistories.length > 0) {
      fields.employmentHistories = employmentHistories;
    }

    const educations = toApplicationEducations(data.education);
    if (educations.length > 0) {
      fields.educations = educations;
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
      `Affinda parsing completed: firstName=${status('firstName')} ` +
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
    };
  }
}
