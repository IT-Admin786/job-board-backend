import { Injectable, Logger } from '@nestjs/common';

import { ContactsService } from '@/auth/contacts/service';
import { UpdateContactCandidateFieldsInput } from '@/auth/contacts/type';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import { JobAttachmentRepository } from '@/job/job-application/job-attachments/repository';
import { JobApplicationRepository } from '@/job/job-application/repository';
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
  ResumeUploadResult,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { ResumeParseStatusEnum } from '@/job/types';

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);

  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobAttachmentRepository: JobAttachmentRepository,
    private readonly contactsService: ContactsService,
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

    const { storageKey } = await this.storage.save(
      uploadedFile.buffer,
      fileName,
    );

    const attachment = await this.jobAttachmentRepository.create({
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
    attachment: JobAttachmentEntity,
    buffer: Buffer,
    fileName: string,
  ): Promise<ResumeUploadResult> {
    const parseAttempts = attachment.parseAttempts + 1;

    try {
      const raw = await this.affindaResumeParser.parse(buffer, fileName);
      const candidate = this.normalizer.normalize(raw);
      const parsedAt = new Date();

      await this.jobAttachmentRepository.updateParseResult(
        attachment.jobAttachmentId,
        {
          status: ResumeParseStatusEnum.PARSED,
          parsedAt,
          parsedData: candidate as unknown as Record<string, unknown>,
          parseError: null,
          parseAttempts,
        },
      );

      const { contactId, note: contactSyncNote } =
        await this.syncContact(candidate);
      await this.applyCandidateFields(jobApplicationId, contactId, candidate);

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

      await this.jobAttachmentRepository.updateParseResult(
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
   * enriches it with fields Affinda actually extracted. Never creates a new
   * Contact: auth.contacts.password_hash is NOT NULL and there is no
   * passwordless-creation path anywhere in the auth module (no invite/
   * self-registration flow, no nullable-password variant), so this flow has
   * no safe way to supply one. This is a known, currently-unsupported
   * business-flow gap for brand-new applicants — surfaced via
   * ResumeUploadResult.contactSyncNote rather than silently dropped.
   */
  private async syncContact(
    data: NormalizedResumeData,
  ): Promise<{ contactId: string | null; note: string | null }> {
    if (!data.email) {
      return {
        contactId: null,
        note: 'No email was extracted from the resume, so no contact could be matched or linked.',
      };
    }

    const contact = await this.contactsService.findByEmail(data.email);
    if (!contact) {
      return {
        contactId: null,
        note:
          'No existing contact matches the extracted email. Automatic contact creation is not supported yet ' +
          '(it would require a password and role this flow cannot safely supply) — the job application was ' +
          'saved without a linked contact.',
      };
    }

    const fields: UpdateContactCandidateFieldsInput = {};

    if (data.firstName) fields.firstName = data.firstName;
    if (data.lastName) fields.lastName = data.lastName;
    if (data.phone) fields.mobile = data.phone;
    if (data.alternatePhone) fields.alternateMobile = data.alternatePhone;
    if (data.linkedinUrl) fields.linkedinUrl = data.linkedinUrl;
    if (data.city) fields.city = data.city;
    if (data.state) fields.state = data.state;
    if (data.country) fields.country = data.country;
    if (data.postalCode) fields.postalCode = data.postalCode;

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

    return { contactId: contact.contactId, note: null };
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

    await this.jobApplicationRepository.updateCandidateFields(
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
    attachment: JobAttachmentEntity,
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
