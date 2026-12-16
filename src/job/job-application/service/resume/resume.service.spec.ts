import { createMock } from '@golevelup/ts-jest';
import { ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactsService } from '@/auth/contacts/service';
import { LanguagesService } from '@/common/languages/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { NormalizedResumeData } from '@/job/job-application/schemas';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import { AffindaResumeParserService } from '@/job/job-application/service/resume/affinda-resume-parser.service';
import { ResumeService } from '@/job/job-application/service/resume/resume.service';
import { normalizeAffindaResumeData } from '@/job/job-application/utils';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules';
import { FileMetadata, MediaTypeEnum } from '@/shared/types';

// The parser's raw output isn't under test: each test sets the normalized
// resume it wants.
jest.mock('@/job/job-application/utils', () => ({
  ...jest.requireActual<object>('@/job/job-application/utils'),
  normalizeAffindaResumeData: jest.fn(),
}));

const JOB_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const ATTACHMENT_ID = 'attachment-1';

const metadata: FileMetadata = {
  fileName: 'resume.pdf',
  fileUrl: 'https://cdn.test/resume.pdf',
  mediaType: MediaTypeEnum.DOCUMENT,
  mimeType: 'application/pdf',
  fileSize: 1024,
};

const createFile = (): Express.Multer.File => ({
  ...createMock<Express.Multer.File>(),
  originalname: 'resume.pdf',
  mimetype: 'application/pdf',
  size: 1024,
  buffer: Buffer.from('%PDF-1.4\n%%EOF'),
});

describe('ResumeService', () => {
  let service: ResumeService;

  const jobApplicationsService = createMock<JobApplicationsService>();
  const jobAttachmentsService = createMock<JobAttachmentsService>();
  const fileUploadService = createMock<FileUploadService>();
  const affindaResumeParser = createMock<AffindaResumeParserService>();
  const contactsService = createMock<ContactsService>();

  const mockParsedResume = (data: Partial<NormalizedResumeData>) => {
    affindaResumeParser.parse.mockResolvedValue({});
    jest
      .mocked(normalizeAffindaResumeData)
      .mockReturnValue({ ...createMock<NormalizedResumeData>(), ...data });
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResumeService,
        { provide: JobApplicationsService, useValue: jobApplicationsService },
        { provide: JobAttachmentsService, useValue: jobAttachmentsService },
        { provide: ContactsService, useValue: contactsService },
        {
          provide: ContactAddressesService,
          useValue: createMock<ContactAddressesService>(),
        },
        {
          provide: ContactEmploymentHistoriesService,
          useValue: createMock<ContactEmploymentHistoriesService>(),
        },
        {
          provide: ContactLanguagesService,
          useValue: createMock<ContactLanguagesService>(),
        },
        { provide: LanguagesService, useValue: createMock<LanguagesService>() },
        { provide: FileUploadService, useValue: fileUploadService },
        { provide: AffindaResumeParserService, useValue: affindaResumeParser },
        { provide: JwtService, useValue: createMock<JwtService>() },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);

    jobApplicationsService.create.mockResolvedValue({
      ...createMock<JobApplicationEntity>(),
      jobApplicationId: JOB_APPLICATION_ID,
    });
    fileUploadService.upload.mockResolvedValue(metadata);
    jobApplicationsService.createResume.mockResolvedValue({
      ...createMock<JobAttachmentEntity>(),
      jobAttachmentId: ATTACHMENT_ID,
      parseAttempts: 0,
    });
  });

  describe('uploadAndParse', () => {
    it("makes the uploaded file the draft's current resume", async () => {
      affindaResumeParser.parse.mockRejectedValue(new Error('timeout'));

      await service.uploadAndParse(JOB_ID, createFile());

      expect(jobApplicationsService.createResume).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
    });

    it('keeps the resume linked when parsing fails', async () => {
      affindaResumeParser.parse.mockRejectedValue(new Error('timeout'));

      const result = await service.uploadAndParse(JOB_ID, createFile());

      expect(result.status).toBe(ResumeParseStatusEnum.PARSE_FAILED);
      expect(jobApplicationsService.createResume).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
      expect(jobApplicationsService.discard).not.toHaveBeenCalled();
    });

    it("makes a profile resume the draft's current resume", async () => {
      await service.uploadAndParse(JOB_ID, metadata, 'contact-1');

      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobApplicationsService.createResume).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
    });

    describe('verified account email', () => {
      const rejection = new ConflictException(
        'An account with this email already exists. Please log in to apply.',
      );

      beforeEach(() => {
        mockParsedResume({ email: 'verified@test.com' });
        jobApplicationsService.checkNotVerifiedAccountEmail.mockRejectedValue(
          rejection,
        );
      });

      it('rejects a guest upload and discards its draft', async () => {
        await expect(service.uploadAndParse(JOB_ID, createFile())).rejects.toBe(
          rejection,
        );

        expect(
          jobApplicationsService.checkNotVerifiedAccountEmail,
        ).toHaveBeenCalledWith('verified@test.com');
        expect(jobApplicationsService.discard).toHaveBeenCalledWith(
          JOB_APPLICATION_ID,
        );
        expect(contactsService.findByEmail).not.toHaveBeenCalled();
        expect(
          jobApplicationsService.replaceDuplicatesAndUpdateCandidateFields,
        ).not.toHaveBeenCalled();
      });

      it('still rejects when discarding the draft fails', async () => {
        jobApplicationsService.discard.mockRejectedValue(new Error('db down'));

        await expect(service.uploadAndParse(JOB_ID, createFile())).rejects.toBe(
          rejection,
        );
      });

      it('does not check a logged-in candidate', async () => {
        contactsService.updateCandidateFields.mockResolvedValue(undefined);

        await service.uploadAndParse(JOB_ID, createFile(), 'contact-1');

        expect(
          jobApplicationsService.checkNotVerifiedAccountEmail,
        ).not.toHaveBeenCalled();
        expect(jobApplicationsService.discard).not.toHaveBeenCalled();
      });
    });
  });
});
