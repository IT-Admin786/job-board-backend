import { createMock } from '@golevelup/ts-jest';
import { ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactLanguagesService } from '@/auth/contact-languages/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { LanguagesService } from '@/common/languages/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { NormalizedResumeData } from '@/job/job-application/schemas';
import { JobApplicationContactSyncService } from '@/job/job-application/service/job-application-contact-sync.service';
import { JobApplicationsService } from '@/job/job-application/service/job-applications.service';
import { AffindaResumeParserService } from '@/job/job-application/service/resume/affinda-resume-parser.service';
import { ResumeService } from '@/job/job-application/service/resume/resume.service';
import { normalizeAffindaResumeData } from '@/job/job-application/utils';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules/file-upload';
import { EducationLevel, FileMetadata, MediaTypeEnum } from '@/shared/types';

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
  const contactSyncService = createMock<JobApplicationContactSyncService>();
  const contactLanguagesService = createMock<ContactLanguagesService>();
  const languagesService = createMock<LanguagesService>();
  const candidate = {
    ...createMock<ContactEntity>(),
    contactId: 'contact-1',
  };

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
        {
          provide: JobApplicationContactSyncService,
          useValue: contactSyncService,
        },
        { provide: ContactLanguagesService, useValue: contactLanguagesService },
        { provide: LanguagesService, useValue: languagesService },
        { provide: FileUploadService, useValue: fileUploadService },
        { provide: AffindaResumeParserService, useValue: affindaResumeParser },
        { provide: JwtService, useValue: createMock<JwtService>() },
      ],
    }).compile();

    service = module.get<ResumeService>(ResumeService);

    const jobApplication = {
      ...createMock<JobApplicationEntity>(),
      jobApplicationId: JOB_APPLICATION_ID,
    };
    jobApplicationsService.create.mockResolvedValue(jobApplication);
    jobApplicationsService.findById.mockResolvedValue(jobApplication);
    fileUploadService.upload.mockResolvedValue(metadata);
    jobApplicationsService.createResume.mockResolvedValue({
      ...createMock<JobAttachmentEntity>(),
      jobAttachmentId: ATTACHMENT_ID,
      parseAttempts: 0,
    });
  });

  describe('uploadAndParsePublic', () => {
    it("makes the uploaded file the draft's current resume", async () => {
      affindaResumeParser.parse.mockRejectedValue(new Error('timeout'));

      await service.uploadAndParsePublic(JOB_ID, createFile());

      expect(jobApplicationsService.createResume).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
    });

    it('keeps the resume linked when parsing fails', async () => {
      affindaResumeParser.parse.mockRejectedValue(new Error('timeout'));

      const result = await service.uploadAndParsePublic(JOB_ID, createFile());

      expect(result.resume.status).toBe(ResumeParseStatusEnum.PARSE_FAILED);
      expect(jobApplicationsService.createResume).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
      expect(jobApplicationsService.discard).not.toHaveBeenCalled();
    });

    it("makes a profile resume the draft's current resume", async () => {
      await service.uploadAndParseCandidate(JOB_ID, metadata, candidate);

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
        await expect(
          service.uploadAndParsePublic(JOB_ID, createFile()),
        ).rejects.toBe(rejection);

        expect(
          jobApplicationsService.checkNotVerifiedAccountEmail,
        ).toHaveBeenCalledWith('verified@test.com');
        expect(jobApplicationsService.discard).toHaveBeenCalledWith(
          JOB_APPLICATION_ID,
        );
        expect(contactSyncService.createOrSyncContact).not.toHaveBeenCalled();
        expect(
          jobApplicationsService.replaceDuplicatesAndUpdateCandidateFields,
        ).not.toHaveBeenCalled();
      });

      it('still rejects when discarding the draft fails', async () => {
        jobApplicationsService.discard.mockRejectedValue(new Error('db down'));

        await expect(
          service.uploadAndParsePublic(JOB_ID, createFile()),
        ).rejects.toBe(rejection);
      });

      it('does not check a logged-in candidate', async () => {
        await service.uploadAndParseCandidate(JOB_ID, createFile(), candidate);

        expect(
          jobApplicationsService.checkNotVerifiedAccountEmail,
        ).not.toHaveBeenCalled();
        expect(jobApplicationsService.discard).not.toHaveBeenCalled();
      });
    });
  });

  describe('contact sync after parsing', () => {
    const parsed = {
      email: 'guest@test.com',
      languages: ['English'],
      skills: [],
      dob: null,
      yearsOfExperience: null,
      workExperience: [
        {
          organization: 'Lincoln High',
          jobTitle: 'Teacher',
          startDate: '2020-01-01',
          endDate: null,
          isCurrent: true,
        },
      ],
      education: [
        {
          organization: 'State University',
          degree: 'B.Ed',
          startDate: null,
          endDate: '2019-05-01',
          isCurrent: false,
        },
      ],
    };

    beforeEach(() => {
      mockParsedResume(parsed);
      contactLanguagesService.findAllForContact.mockResolvedValue([]);
      languagesService.findOrCreateManyByNames.mockResolvedValue([
        { languageId: 'language-1', name: 'English' },
      ] as never);
    });

    it('saves the parsed work experience and education onto the application', async () => {
      await service.uploadAndParsePublic(JOB_ID, createFile());

      expect(
        jobApplicationsService.replaceDuplicatesAndUpdateCandidateFields,
      ).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        JOB_ID,
        expect.objectContaining({
          email: 'guest@test.com',
          employmentHistories: [
            expect.objectContaining({
              schoolName: 'Lincoln High',
              title: 'Teacher',
              currentlyWorking: true,
            }),
          ],
          educations: [
            expect.objectContaining({
              educationLevel: EducationLevel.UNDERGRADUATE,
              nameOfSchool: 'State University',
              degree: 'B.Ed',
            }),
          ],
        }),
      );
    });

    it("creates or syncs a guest's contact and adds the languages to it", async () => {
      contactSyncService.createOrSyncContact.mockResolvedValue('contact-2');

      await service.uploadAndParsePublic(JOB_ID, createFile());

      expect(contactSyncService.createOrSyncContact).toHaveBeenCalledWith(
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
      expect(contactLanguagesService.bulkCreateRecords).toHaveBeenCalledWith([
        {
          contactId: 'contact-2',
          languageId: 'language-1',
          languageName: 'English',
        },
      ]);
    });

    it('adds no languages when no contact was linked', async () => {
      contactSyncService.createOrSyncContact.mockResolvedValue(null);

      await service.uploadAndParsePublic(JOB_ID, createFile());

      expect(contactLanguagesService.bulkCreateRecords).not.toHaveBeenCalled();
    });

    it('queues the logged-in candidate sync and adds the languages', async () => {
      await service.uploadAndParseCandidate(JOB_ID, createFile(), candidate);

      expect(contactSyncService.createOrSyncContact).not.toHaveBeenCalled();
      expect(contactSyncService.syncCandidate).toHaveBeenCalledWith(
        candidate,
        expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
      );
      expect(contactLanguagesService.bulkCreateRecords).toHaveBeenCalledWith([
        expect.objectContaining({ contactId: 'contact-1' }),
      ]);
    });

    it('does not sync when parsing fails', async () => {
      affindaResumeParser.parse.mockRejectedValue(new Error('timeout'));

      await service.uploadAndParseCandidate(JOB_ID, createFile(), candidate);

      expect(contactSyncService.syncCandidate).not.toHaveBeenCalled();
      expect(contactLanguagesService.bulkCreateRecords).not.toHaveBeenCalled();
    });
  });
});
