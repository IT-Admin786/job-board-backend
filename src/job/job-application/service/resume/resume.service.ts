import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { env } from '@/env';
import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import {
  JobApplicationRepository,
  JobAttachmentRepository,
} from '@/job/job-application/repository';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import { ResumeFileValidatorService } from '@/job/job-application/service/resume-file-validator.service';
import {
  ResumeMalwareScannerService,
  ResumeMalwareScanResult,
  ResumeMalwareScanStatusEnum,
} from '@/job/job-application/service/resume-malware-scanner.service';
import {
  AffindaParseError,
  AffindaResumeParserService,
} from '@/job/job-application/service/resume/affinda-resume-parser.service';
import { ResumeNormalizerService } from '@/job/job-application/service/resume/resume-normalizer.service';
import { ResumeStorageService } from '@/job/job-application/service/resume/resume-storage.service';
import {
  NormalizedResumeData,
  ResumeUploadResult,
} from '@/job/job-application/types';
import { ResumeParseStatusEnum } from '@/job/types';

@Injectable()
export class ResumeService {
  private readonly logger = new Logger(ResumeService.name);

  constructor(
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobAttachmentRepository: JobAttachmentRepository,
    private readonly fileValidator: ResumeFileValidatorService,
    private readonly malwareScanner: ResumeMalwareScannerService,
    private readonly storage: ResumeStorageService,
    private readonly affindaResumeParser: AffindaResumeParserService,
    private readonly normalizer: ResumeNormalizerService,
  ) {}

  /**
   * jobApplicationId is optional: a resume can be uploaded standalone,
   * before a job application exists. When given, it must reference a real
   * application (404 otherwise) and successfully parsed candidate data is
   * persisted onto it; when omitted, the resume is stored and parsed but
   * left unassociated.
   */
  async uploadAndParse(
    jobApplicationId: string | null,
    file: Express.Multer.File | undefined,
  ): Promise<ResumeUploadResult> {
    if (jobApplicationId) {
      await this.jobApplicationsService.findById(jobApplicationId);
    }

    const { fileName } = this.fileValidator.validate(file);
    const uploadedFile = file as Express.Multer.File;

    await this.runMalwareScan(uploadedFile.buffer);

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

  async reparse(jobAttachmentId: string): Promise<ResumeUploadResult> {
    const attachment =
      await this.jobAttachmentRepository.findById(jobAttachmentId);

    if (!attachment) {
      throw new NotFoundException('Resume attachment not found');
    }

    if (attachment.parseAttempts >= env.RESUME_PARSE_MAX_ATTEMPTS) {
      throw new ConflictException(
        'Maximum resume parse attempts exceeded. Please upload the resume again.',
      );
    }

    const buffer = await this.storage.read(attachment.attachmentUrl);

    return this.parseAndPersist(
      attachment.jobApplicationId ?? null,
      attachment,
      buffer,
      attachment.name,
    );
  }

  // ====== Helper functions ======

  private async parseAndPersist(
    jobApplicationId: string | null,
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

      if (jobApplicationId) {
        await this.applyCandidateFields(jobApplicationId, candidate);
      }

      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.PARSED,
        parsedAt,
        candidate,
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
      // sees resume.status = parse_failed and can retry via reparse().
      return this.buildResult(
        jobApplicationId,
        attachment,
        ResumeParseStatusEnum.PARSE_FAILED,
        null,
        null,
      );
    }
  }

  private async applyCandidateFields(
    jobApplicationId: string,
    data: NormalizedResumeData,
  ): Promise<void> {
    const fields: Parameters<
      JobApplicationRepository['updateCandidateFields']
    >[1] = {};

    if (data.firstName) fields.firstName = data.firstName;
    if (data.middleName) fields.middleName = data.middleName;
    if (data.lastName) fields.lastName = data.lastName;
    if (data.email) fields.email = data.email;
    if (data.phone) fields.primaryMobile = data.phone;
    if (data.linkedinUrl) fields.linkedinUrl = data.linkedinUrl;
    if (data.yearsOfExperience !== null) {
      fields.yearsOfExperience = data.yearsOfExperience;
    }

    const dob = this.parseDob(data.dob);
    if (dob) fields.dob = dob;

    if (Object.keys(fields).length === 0) return;

    await this.jobApplicationRepository.updateCandidateFields(
      jobApplicationId,
      fields,
    );
  }

  private parseDob(value: string | null): Date | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private buildResult(
    jobApplicationId: string | null,
    attachment: JobAttachmentEntity,
    status: ResumeParseStatusEnum,
    parsedAt: Date | null,
    candidate: NormalizedResumeData | null,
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
    };
  }

  private async runMalwareScan(buffer: Buffer): Promise<void> {
    const result = await this.safelyRunScan(buffer);

    if (result.status === ResumeMalwareScanStatusEnum.INFECTED) {
      throw new BadRequestException(
        'The uploaded resume failed security validation.',
      );
    }

    if (
      result.status === ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE &&
      this.malwareScanner.isScanRequired()
    ) {
      throw new BadRequestException(
        'The resume could not be safely processed.',
      );
    }
  }

  private async safelyRunScan(
    buffer: Buffer,
  ): Promise<ResumeMalwareScanResult> {
    try {
      return await this.malwareScanner.scan(buffer);
    } catch (error) {
      this.logger.warn(
        `Malware scan failed unexpectedly: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { status: ResumeMalwareScanStatusEnum.SCAN_UNAVAILABLE };
    }
  }
}
