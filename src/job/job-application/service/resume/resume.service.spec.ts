import { ConflictException, NotFoundException } from '@nestjs/common';

import { JobAttachmentEntity } from '@/job/entity/job-attachments.entity';
import {
  JobApplicationRepository,
  JobAttachmentRepository,
} from '@/job/job-application/repository';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import { ResumeFileValidatorService } from '@/job/job-application/service/resume-file-validator.service';
import {
  ResumeMalwareScannerService,
  ResumeMalwareScanStatusEnum,
} from '@/job/job-application/service/resume-malware-scanner.service';
import { buildMulterFile } from '@/job/job-application/service/resume-test.spec-helper';
import {
  AffindaParseError,
  AffindaResumeParserService,
} from '@/job/job-application/service/resume/affinda-resume-parser.service';
import { ResumeNormalizerService } from '@/job/job-application/service/resume/resume-normalizer.service';
import { ResumeStorageService } from '@/job/job-application/service/resume/resume-storage.service';
import { ResumeService } from '@/job/job-application/service/resume/resume.service';
import {
  NormalizedResumeData,
  ResumeFileFormatEnum,
} from '@/job/job-application/types';
import { ResumeParseStatusEnum } from '@/job/types';

describe('ResumeService', () => {
  const jobApplicationId = 'job-app-1';
  const normalized: NormalizedResumeData = {
    firstName: 'Rohan',
    middleName: null,
    lastName: 'Sharma',
    email: 'rohan@example.com',
    phone: '+919876543210',
    linkedinUrl: 'https://www.linkedin.com/in/rohan-sharma',
    dob: null,
    yearsOfExperience: 6,
    summary: 'Backend engineer',
    currentEmployer: 'Acme',
    skills: ['Node.js'],
    languages: ['English'],
    websites: [],
    certifications: [],
    education: [],
    workExperience: [],
  };

  let findByIdMock: jest.Mock;
  let updateCandidateFieldsMock: jest.Mock;
  let createAttachmentMock: jest.Mock;
  let findAttachmentByIdMock: jest.Mock;
  let updateParseResultMock: jest.Mock;
  let validateMock: jest.Mock;
  let scanMock: jest.Mock;
  let isScanRequiredMock: jest.Mock;
  let saveMock: jest.Mock;
  let readMock: jest.Mock;
  let affindaParseMock: jest.Mock;
  let service: ResumeService;

  function buildAttachment(
    overrides: Partial<JobAttachmentEntity> = {},
  ): JobAttachmentEntity {
    return {
      jobAttachmentId: 'attachment-1',
      jobApplicationId,
      name: 'resume.pdf',
      attachmentUrl: 'storage-key.pdf',
      mimeType: 'application/pdf',
      size: 1024,
      status: ResumeParseStatusEnum.PARSE_PENDING,
      parsedAt: null,
      parsedData: null,
      parseError: null,
      parseAttempts: 0,
      ...overrides,
    } as JobAttachmentEntity;
  }

  beforeEach(() => {
    findByIdMock = jest.fn().mockResolvedValue({});
    updateCandidateFieldsMock = jest.fn().mockResolvedValue(undefined);
    createAttachmentMock = jest.fn().mockResolvedValue(buildAttachment());
    findAttachmentByIdMock = jest.fn().mockResolvedValue(buildAttachment());
    updateParseResultMock = jest.fn().mockResolvedValue(undefined);
    validateMock = jest.fn().mockReturnValue({
      format: ResumeFileFormatEnum.PDF,
      fileName: 'resume.pdf',
    });
    scanMock = jest
      .fn()
      .mockResolvedValue({ status: ResumeMalwareScanStatusEnum.CLEAN });
    isScanRequiredMock = jest.fn().mockReturnValue(false);
    saveMock = jest.fn().mockResolvedValue({ storageKey: 'storage-key.pdf' });
    readMock = jest.fn().mockResolvedValue(Buffer.from('stored file'));
    affindaParseMock = jest.fn().mockResolvedValue({});

    service = new ResumeService(
      { findById: findByIdMock } as unknown as JobApplicationsService,
      {
        updateCandidateFields: updateCandidateFieldsMock,
      } as unknown as JobApplicationRepository,
      {
        create: createAttachmentMock,
        findById: findAttachmentByIdMock,
        updateParseResult: updateParseResultMock,
      } as unknown as JobAttachmentRepository,
      { validate: validateMock } as unknown as ResumeFileValidatorService,
      {
        scan: scanMock,
        isScanRequired: isScanRequiredMock,
      } as unknown as ResumeMalwareScannerService,
      { save: saveMock, read: readMock } as unknown as ResumeStorageService,
      { parse: affindaParseMock } as unknown as AffindaResumeParserService,
      {
        normalize: jest.fn().mockReturnValue(normalized),
      } as unknown as ResumeNormalizerService,
    );
  });

  describe('uploadAndParse', () => {
    it('validates, scans, stores, creates the attachment, parses, and persists candidate fields on success', async () => {
      const file = buildMulterFile({
        buffer: Buffer.from('file'),
        originalname: 'resume.pdf',
      });

      const result = await service.uploadAndParse(jobApplicationId, file);

      expect(findByIdMock).toHaveBeenCalledWith(jobApplicationId);
      expect(scanMock).toHaveBeenCalled();
      expect(saveMock).toHaveBeenCalledWith(file.buffer, 'resume.pdf');
      expect(createAttachmentMock).toHaveBeenCalledWith(
        expect.objectContaining({
          jobApplicationId,
          status: ResumeParseStatusEnum.PARSE_PENDING,
        }),
      );
      expect(updateParseResultMock).toHaveBeenCalledWith(
        'attachment-1',
        expect.objectContaining({ status: ResumeParseStatusEnum.PARSED }),
      );
      expect(updateCandidateFieldsMock).toHaveBeenCalledWith(
        jobApplicationId,
        expect.objectContaining({
          firstName: 'Rohan',
          lastName: 'Sharma',
          email: 'rohan@example.com',
          primaryMobile: '+919876543210',
        }),
      );
      expect(result.status).toBe(ResumeParseStatusEnum.PARSED);
      expect(result.candidate).toEqual(normalized);
    });

    it('rejects a 404 when the given job application does not exist, before doing anything else', async () => {
      findByIdMock.mockRejectedValue(new NotFoundException());

      await expect(
        service.uploadAndParse(jobApplicationId, buildMulterFile()),
      ).rejects.toThrow(NotFoundException);
      expect(scanMock).not.toHaveBeenCalled();
      expect(saveMock).not.toHaveBeenCalled();
    });

    it('uploads and parses a resume standalone when no job application id is given', async () => {
      const result = await service.uploadAndParse(null, buildMulterFile());

      expect(findByIdMock).not.toHaveBeenCalled();
      expect(createAttachmentMock).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: null }),
      );
      expect(updateCandidateFieldsMock).not.toHaveBeenCalled();
      expect(result.jobApplicationId).toBeNull();
      expect(result.candidate).toEqual(normalized);
    });

    it('rejects malware-positive files before storing anything', async () => {
      scanMock.mockResolvedValue({
        status: ResumeMalwareScanStatusEnum.INFECTED,
      });

      await expect(
        service.uploadAndParse(jobApplicationId, buildMulterFile()),
      ).rejects.toThrow();
      expect(saveMock).not.toHaveBeenCalled();
      expect(createAttachmentMock).not.toHaveBeenCalled();
    });

    it('keeps the uploaded resume and returns parse_failed (not an error) when Affinda parsing fails', async () => {
      affindaParseMock.mockRejectedValue(
        new AffindaParseError(
          'network_error',
          'Could not reach the resume parsing service.',
        ),
      );

      const result = await service.uploadAndParse(
        jobApplicationId,
        buildMulterFile(),
      );

      expect(result.status).toBe(ResumeParseStatusEnum.PARSE_FAILED);
      expect(result.candidate).toBeNull();
      expect(updateParseResultMock).toHaveBeenCalledWith(
        'attachment-1',
        expect.objectContaining({
          status: ResumeParseStatusEnum.PARSE_FAILED,
          // The internal reason code is retained alongside the safe
          // message so a parse_failed row is self-diagnosing (JBB-46).
          parseError:
            '[network_error] Could not reach the resume parsing service.',
        }),
      );
      expect(updateCandidateFieldsMock).not.toHaveBeenCalled();
    });

    it('only overwrites job_applications fields Affinda actually returned a value for', async () => {
      const normalizeMock = jest.fn().mockReturnValue({
        ...normalized,
        email: null,
        linkedinUrl: null,
      });
      service = new ResumeService(
        { findById: findByIdMock } as unknown as JobApplicationsService,
        {
          updateCandidateFields: updateCandidateFieldsMock,
        } as unknown as JobApplicationRepository,
        {
          create: createAttachmentMock,
          findById: findAttachmentByIdMock,
          updateParseResult: updateParseResultMock,
        } as unknown as JobAttachmentRepository,
        { validate: validateMock } as unknown as ResumeFileValidatorService,
        {
          scan: scanMock,
          isScanRequired: isScanRequiredMock,
        } as unknown as ResumeMalwareScannerService,
        { save: saveMock, read: readMock } as unknown as ResumeStorageService,
        { parse: affindaParseMock } as unknown as AffindaResumeParserService,
        { normalize: normalizeMock } as unknown as ResumeNormalizerService,
      );

      await service.uploadAndParse(jobApplicationId, buildMulterFile());

      const [, fields] = updateCandidateFieldsMock.mock.calls[0] as [
        string,
        Record<string, unknown>,
      ];
      expect(fields).not.toHaveProperty('email');
      expect(fields).not.toHaveProperty('linkedinUrl');
      expect(fields.firstName).toBe('Rohan');
    });
  });

  describe('reparse', () => {
    it('re-reads the stored file and retries parsing', async () => {
      findAttachmentByIdMock.mockResolvedValue(
        buildAttachment({
          status: ResumeParseStatusEnum.PARSE_FAILED,
          parseAttempts: 1,
        }),
      );

      const result = await service.reparse('attachment-1');

      expect(readMock).toHaveBeenCalledWith('storage-key.pdf');
      expect(saveMock).not.toHaveBeenCalled();
      expect(result.status).toBe(ResumeParseStatusEnum.PARSED);
    });

    it('404s when the attachment does not exist', async () => {
      findAttachmentByIdMock.mockResolvedValue(null);

      await expect(service.reparse('attachment-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('refuses to retry once the maximum attempt count is reached', async () => {
      findAttachmentByIdMock.mockResolvedValue(
        buildAttachment({ parseAttempts: 3 }),
      );

      await expect(service.reparse('attachment-1')).rejects.toThrow(
        ConflictException,
      );
      expect(affindaParseMock).not.toHaveBeenCalled();
    });
  });
});
