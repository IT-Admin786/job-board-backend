import { createMock } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactAddressesService } from '@/auth/contact-addresses/service';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import { ContactDocumentsService } from '@/auth/contact-documents/service';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { MobileNumbersService } from '@/auth/mobile-numbers/service';
import { RolesService } from '@/auth/roles/service';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationActivitiesService } from '@/job/job-application-activities/service';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import {
  CreateJobApplicationDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  JobApplicationContactSyncService,
  JobApplicationNotificationsService,
  JobApplicationQueue,
  JobApplicationsService,
} from '@/job/job-application/service';
import {
  ApplicationDateFilterEnum,
  ApplicationFile,
  AttachFilesFunction,
  CheckIsDraftFunction,
  DraftUpdateAttachments,
  JobApplicationQueueActionEnum,
  JobApplicationSubmission,
} from '@/job/job-application/types';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobEntity } from '@/job/jobs/entity';
import { JobsService } from '@/job/jobs/service';
import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
import { JobApplicationStatusEnum, ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules';
import {
  FileMetadata,
  FileUploadFolderEnum,
  MediaTypeEnum,
} from '@/shared/types';
import { toFileMetadata } from '@/shared/utils';

const JOB_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
// Updates are only allowed for the logged-in candidate who owns the
// application; test applications belong to this contact by default.
const OWNER_ID = 'owner-1';
const OWNER = { contactId: OWNER_ID } as ContactEntity;

const createFile = (originalname: string): Express.Multer.File => ({
  ...createMock<Express.Multer.File>(),
  originalname,
  mimetype: 'application/pdf',
  size: 1024,
  // A real PDF header: profile files are re-validated by magic bytes.
  buffer: Buffer.from('%PDF-1.4\n%%EOF'),
});

const createJobApplication = (
  overrides: Partial<JobApplicationEntity> = {},
): JobApplicationEntity => ({
  ...createMock<JobApplicationEntity>(),
  jobApplicationId: JOB_APPLICATION_ID,
  jobId: JOB_ID,
  resumeId: null,
  coverLetterId: null,
  status: JobApplicationStatusEnum.DRAFT,
  contactId: OWNER_ID,
  // Complete, so it can be submitted.
  firstName: 'Irshad',
  lastName: 'Kurawale',
  email: 'irshad.kurawale@gmail.com',
  primaryMobile: '5432987654',
  ...overrides,
});

describe('JobApplicationsService', () => {
  let service: JobApplicationsService;
  let contactSyncService: JobApplicationContactSyncService;

  const jobApplicationRepository = createMock<JobApplicationRepository>();
  const jobsService = createMock<JobsService>();
  const fileUploadService = createMock<FileUploadService>();
  const jobAttachmentsService = createMock<JobAttachmentsService>();
  const contactDocumentsService = createMock<ContactDocumentsService>();
  const contactsService = createMock<ContactsService>();
  const mobileNumbersService = createMock<MobileNumbersService>();
  const jwtService = createMock<JwtService>();
  const jobScreeningQuestionsService =
    createMock<JobScreeningQuestionsService>();
  const jobApplicationActivitiesService =
    createMock<JobApplicationActivitiesService>();
  const jobApplicationNotificationsService =
    createMock<JobApplicationNotificationsService>();
  const jobApplicationQueue = createMock<JobApplicationQueue>();

  const createDto: CreateJobApplicationDto = {
    jobId: JOB_ID,
    firstName: 'Irshad',
    lastName: 'Kurawale',
    email: 'irshad.kurawale@gmail.com',
    primaryMobile: '5432987654',
  };

  // The repository receives attachFiles as a callback; run it against the
  // given entity so the service's upload logic is exercised.
  const runAttachFiles =
    (jobApplication: JobApplicationEntity) =>
    async (
      attachFiles: AttachFilesFunction,
      resume?: ApplicationFile,
      coverLetter?: ApplicationFile,
    ) => {
      await attachFiles(jobApplication, resume, coverLetter);
      return jobApplication;
    };

  // The reload after submitting sees the submitted status, as the DB would.
  // Like the conditional update, only a draft is submitted.
  const mockSubmitOn = (jobApplication: JobApplicationEntity) =>
    jobApplicationRepository.submit.mockImplementation(
      (_jobApplicationId: string, submission: JobApplicationSubmission) => {
        if (jobApplication.status !== JobApplicationStatusEnum.DRAFT) {
          return Promise.resolve(false);
        }
        Object.assign(jobApplication, submission);

        return Promise.resolve(true);
      },
    );

  const mockCreatePublic = (jobApplication: JobApplicationEntity) =>
    jobApplicationRepository.createPublic.mockImplementation(
      (
        _dto: CreateJobApplicationDto,
        attachFiles: AttachFilesFunction,
        resume?: ApplicationFile,
        coverLetter?: ApplicationFile,
      ) => {
        // Create returns the application reloaded with its attachments.
        jobApplicationRepository.findByIdWithAttachments.mockResolvedValue(
          jobApplication,
        );
        mockSubmitOn(jobApplication);

        return runAttachFiles(jobApplication)(attachFiles, resume, coverLetter);
      },
    );

  // Acts like the repository on the given entity, standing in for the
  // locked row: runs the draft check on it, then applies the update's fields
  // as the merge does (a null sent for a field clears it, an omitted one is
  // kept) and the uploaded attachments, reporting the ones replaced.
  const mockUpdatePublic = (jobApplication: JobApplicationEntity) =>
    jobApplicationRepository.updatePublic.mockImplementation(
      (
        _jobApplicationId: string,
        dto: UpdateJobApplicationDto,
        attachments: DraftUpdateAttachments,
        checkIsDraft: CheckIsDraftFunction,
      ) => {
        checkIsDraft(jobApplication);

        const { address: _address, ...fields } = dto;
        Object.assign(jobApplication, fields);

        const replacedAttachmentIds: string[] = [];
        if (attachments.resumeId !== undefined) {
          if (jobApplication.resumeId != null) {
            replacedAttachmentIds.push(jobApplication.resumeId);
          }
          jobApplication.resumeId = attachments.resumeId;
        }
        if (attachments.coverLetterId !== undefined) {
          if (jobApplication.coverLetterId != null) {
            replacedAttachmentIds.push(jobApplication.coverLetterId);
          }
          jobApplication.coverLetterId = attachments.coverLetterId;
        }

        jobApplicationRepository.findByIdWithAttachments.mockResolvedValue(
          jobApplication,
        );
        mockSubmitOn(jobApplication);

        return Promise.resolve({
          jobApplication,
          replacedAttachmentIds,
          linkedContactId: null,
        });
      },
    );

  const mockJob = { ...createMock<JobEntity>(), jobId: JOB_ID };

  // A profile document's already-stored file.
  const profileFile = (fileName: string): FileMetadata => ({
    fileName,
    fileUrl: `https://cdn.test/candidates/${fileName}`,
    mediaType: MediaTypeEnum.DOCUMENT,
    mimeType: 'application/pdf',
    fileSize: 100,
  });

  const mockFailedUpload = { ...createMock<FileMetadata>(), fileUrl: '' };

  // Each upload gets a unique URL and each attachment a matching id,
  // e.g. resume.pdf -> attachment-resume.pdf
  const mockSuccessfulUploads = () => {
    fileUploadService.upload.mockImplementation(
      (file: Express.Multer.File, _folder: FileUploadFolderEnum) =>
        Promise.resolve(
          toFileMetadata(file, {
            key: file.originalname,
            url: `https://cdn.test/${file.originalname}`,
            mimeType: file.mimetype,
            size: file.size,
          }),
        ),
    );

    const mockAttachmentEntity = createMock<JobAttachmentEntity>();

    jobAttachmentsService.create.mockImplementation(({ name }) =>
      Promise.resolve({
        ...mockAttachmentEntity,
        jobAttachmentId: `attachment-${name}`,
      }),
    );
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationsService,
        {
          provide: JobApplicationRepository,
          useValue: jobApplicationRepository,
        },
        { provide: JobsService, useValue: jobsService },
        { provide: FileUploadService, useValue: fileUploadService },
        { provide: JobAttachmentsService, useValue: jobAttachmentsService },
        { provide: ContactDocumentsService, useValue: contactDocumentsService },
        {
          provide: JobScreeningQuestionsService,
          useValue: jobScreeningQuestionsService,
        },
        {
          provide: JobApplicationActivitiesService,
          useValue: jobApplicationActivitiesService,
        },
        {
          provide: JobApplicationNotificationsService,
          useValue: jobApplicationNotificationsService,
        },
        { provide: ContactsService, useValue: contactsService },
        {
          provide: ContactEducationsService,
          useValue: createMock<ContactEducationsService>(),
        },
        {
          provide: ContactEmploymentHistoriesService,
          useValue: createMock<ContactEmploymentHistoriesService>(),
        },
        {
          provide: ContactCertificationsService,
          useValue: createMock<ContactCertificationsService>(),
        },
        {
          provide: ContactAddressesService,
          useValue: createMock<ContactAddressesService>(),
        },
        { provide: RolesService, useValue: createMock<RolesService>() },
        { provide: MobileNumbersService, useValue: mobileNumbersService },
        { provide: JwtService, useValue: jwtService },
        { provide: JobApplicationQueue, useValue: jobApplicationQueue },
        // Real, so the contact sync is exercised through the service.
        JobApplicationContactSyncService,
      ],
    }).compile();

    service = module.get<JobApplicationsService>(JobApplicationsService);
    contactSyncService = module.get(JobApplicationContactSyncService);
    jobsService.findById.mockResolvedValue(mockJob);
    jobApplicationRepository.findConflicting.mockResolvedValue(null);
    jobScreeningQuestionsService.findByJobId.mockResolvedValue([]);
    contactsService.existsVerifiedAccountByEmail.mockResolvedValue(false);
  });

  const expectedSubmission = {
    status: JobApplicationStatusEnum.APPLIED,
    appliedAt: expect.any(Date) as Date,
  };

  // Every candidate path submits only while the candidate still owns it.
  const expectSubmitted = () => {
    expect(jobApplicationRepository.submit).toHaveBeenCalledWith(
      JOB_APPLICATION_ID,
      expectedSubmission,
      OWNER_ID,
    );
    expect(jobApplicationActivitiesService.record).toHaveBeenCalledWith({
      jobApplicationId: JOB_APPLICATION_ID,
      activityType: JobApplicationActivityTypeEnum.APPLIED,
      description: 'Application received',
      status: JobApplicationStatusEnum.APPLIED,
    });
  };

  const expectNotSubmitted = () => {
    expect(jobApplicationRepository.submit).not.toHaveBeenCalled();
    expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    expect(
      jobApplicationNotificationsService.notifySubmitted,
    ).not.toHaveBeenCalled();
  };

  const mockJobHasScreeningQuestions = () =>
    jobScreeningQuestionsService.findByJobId.mockResolvedValue([
      createMock<JobScreeningQuestionEntity>(),
    ]);

  describe('create', () => {
    it('creates a draft job application for an existing job', async () => {
      const created = createJobApplication();
      jobApplicationRepository.create.mockResolvedValue(created);

      const result = await service.create(JOB_ID);

      expect(jobsService.findById).toHaveBeenCalledWith(JOB_ID);
      expect(jobApplicationRepository.create).toHaveBeenCalledWith({
        jobId: JOB_ID,
        status: JobApplicationStatusEnum.DRAFT,
      });
      expect(result).toBe(created);
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the job does not exist', async () => {
      jobsService.findById.mockRejectedValue(
        new NotFoundException('Job not found'),
      );

      await expect(service.create(JOB_ID)).rejects.toThrow(NotFoundException);
      expect(jobApplicationRepository.create).not.toHaveBeenCalled();
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });
  });

  describe('unverified school', () => {
    const jobWithSchool = (verifiedAt: Date | null) =>
      ({
        ...mockJob,
        schoolId: 'school-1',
        school: { schoolId: 'school-1', verifiedAt },
      }) as unknown as JobEntity;

    const notAccepting = "This job isn't accepting applications yet";

    beforeEach(() => {
      jobsService.findById.mockResolvedValue(jobWithSchool(null));
    });

    it('rejects the draft created by a resume upload', async () => {
      await expect(service.create(JOB_ID)).rejects.toThrow(notAccepting);
      expect(jobApplicationRepository.create).not.toHaveBeenCalled();
    });

    it('rejects a direct application before uploading anything', async () => {
      await expect(
        service.saveJobApplication(createDto, createFile('resume.pdf')),
      ).rejects.toThrow(BadRequestException);
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobApplicationRepository.createPublic).not.toHaveBeenCalled();
      expectNotSubmitted();
    });

    it('rejects submitting an existing draft before uploading anything', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication(),
      );

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          { firstName: 'Irshad' },
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(notAccepting);
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
      expectNotSubmitted();
    });

    it('accepts applications once the school is verified', async () => {
      jobsService.findById.mockResolvedValue(jobWithSchool(new Date()));
      jobApplicationRepository.create.mockResolvedValue(createJobApplication());

      await expect(service.create(JOB_ID)).resolves.toBeDefined();
    });

    it('accepts applications to a job posted without a school', async () => {
      jobsService.findById.mockResolvedValue({
        ...mockJob,
        schoolId: null,
        school: null,
      });
      jobApplicationRepository.create.mockResolvedValue(createJobApplication());

      await expect(service.create(JOB_ID)).resolves.toBeDefined();
    });
  });

  describe('saveJobApplication', () => {
    const candidate = {
      ...createMock<ContactEntity>(),
      contactId: 'contact-1',
    };

    it('requires a resume when none is uploaded and no profile resume is asked for', async () => {
      await expect(service.saveJobApplication(createDto)).rejects.toThrow(
        'Resume is required',
      );
      expect(jobApplicationRepository.createPublic).not.toHaveBeenCalled();
    });

    it('saves the logged-in candidate as the owner, and no owner for a guest', async () => {
      mockSuccessfulUploads();
      mockCreatePublic(createJobApplication());

      await service.saveJobApplication(
        createDto,
        createFile('resume.pdf'),
        undefined,
        candidate,
      );
      await service.saveJobApplication(
        createDto,
        createFile('resume.pdf'),
        undefined,
        null,
      );

      const [loggedIn, guest] =
        jobApplicationRepository.createPublic.mock.calls;
      expect(loggedIn[0]).toEqual({ ...createDto, contactId: 'contact-1' });
      expect(guest[0]).toEqual({ ...createDto, contactId: undefined });
    });

    it('rejects useProfileResume for a guest', async () => {
      await expect(
        service.saveJobApplication(
          { ...createDto, useProfileResume: true },
          undefined,
          undefined,
          null,
        ),
      ).rejects.toThrow(UnauthorizedException);
      expect(contactDocumentsService.getPrimaryResume).not.toHaveBeenCalled();
    });

    it("attaches the candidate's profile resume without re-uploading it", async () => {
      const profileResume = profileFile('profile.pdf');
      contactDocumentsService.getPrimaryResume.mockResolvedValue(profileResume);
      mockSuccessfulUploads();
      mockCreatePublic(createJobApplication());

      await service.saveJobApplication(
        { ...createDto, useProfileResume: true },
        undefined,
        undefined,
        candidate,
      );

      expect(contactDocumentsService.getPrimaryResume).toHaveBeenCalledWith(
        'contact-1',
      );
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobAttachmentsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'profile.pdf',
          attachmentUrl: profileResume.fileUrl,
        }),
      );
      // The profile-only fields never reach the entity.
      expect(jobApplicationRepository.createPublic.mock.calls[0][0]).toEqual({
        ...createDto,
        contactId: 'contact-1',
      });
    });

    it('prefers an uploaded resume over the profile resume', async () => {
      mockSuccessfulUploads();
      mockCreatePublic(createJobApplication());

      await service.saveJobApplication(
        { ...createDto, useProfileResume: true },
        createFile('resume.pdf'),
        undefined,
        candidate,
      );

      expect(contactDocumentsService.getPrimaryResume).not.toHaveBeenCalled();
    });

    it("uses one of the candidate's saved cover letters by id", async () => {
      const coverLetter = profileFile('saved-cover-letter.pdf');
      contactDocumentsService.getCoverLetter.mockResolvedValue(coverLetter);
      mockSuccessfulUploads();
      mockCreatePublic(createJobApplication());

      await service.saveJobApplication(
        { ...createDto, coverLetterDocumentId: 'cover-letter-1' },
        createFile('resume.pdf'),
        undefined,
        candidate,
      );

      expect(contactDocumentsService.getCoverLetter).toHaveBeenCalledWith(
        'contact-1',
        'cover-letter-1',
      );
      expect(jobAttachmentsService.create).toHaveBeenCalledWith(
        expect.objectContaining({ attachmentUrl: coverLetter.fileUrl }),
      );
    });

    it('throws NotFoundException when the job does not exist', async () => {
      jobsService.findById.mockRejectedValue(
        new NotFoundException('Job not found'),
      );

      await expect(
        service.saveJobApplication(createDto, createFile('resume.pdf')),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationRepository.findConflicting).not.toHaveBeenCalled();
      expect(jobApplicationRepository.createPublic).not.toHaveBeenCalled();
    });

    it('throws ConflictException when a matching application exists', async () => {
      jobApplicationRepository.findConflicting.mockResolvedValue(
        createJobApplication(),
      );

      await expect(
        service.saveJobApplication(createDto, createFile('resume.pdf')),
      ).rejects.toThrow(ConflictException);
      expect(jobApplicationRepository.findConflicting).toHaveBeenCalledWith({
        jobId: createDto.jobId,
        email: createDto.email,
        primaryMobile: createDto.primaryMobile,
      });
      expect(jobApplicationRepository.createPublic).not.toHaveBeenCalled();
      expect(fileUploadService.upload).not.toHaveBeenCalled();
    });

    it('saves the application as a draft and attaches the uploaded resume', async () => {
      const jobApplication = createJobApplication();
      const resume = createFile('resume.pdf');
      mockCreatePublic(jobApplication);
      mockSuccessfulUploads();

      const result = await service.saveJobApplication(createDto, resume);

      expect(jobApplicationRepository.createPublic).toHaveBeenCalledWith(
        createDto,
        expect.any(Function),
        resume,
        undefined,
      );
      expectNotSubmitted();
      expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
      expect(fileUploadService.upload).toHaveBeenCalledTimes(1);
      expect(fileUploadService.upload).toHaveBeenCalledWith(
        resume,
        FileUploadFolderEnum.RESUMES,
      );
      expect(jobAttachmentsService.create).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        name: 'resume.pdf',
        attachmentUrl: 'https://cdn.test/resume.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        status: ResumeParseStatusEnum.UPLOADED,
      });
      expect(jobAttachmentsService.softDelete).not.toHaveBeenCalled();
      expect(result.resumeId).toBe('attachment-resume.pdf');
      expect(result.coverLetterId).toBeNull();
    });

    it('keeps the application a draft when the job has screening questions', async () => {
      const jobApplication = createJobApplication();
      mockCreatePublic(jobApplication);
      mockSuccessfulUploads();
      mockJobHasScreeningQuestions();

      const result = await service.saveJobApplication(
        createDto,
        createFile('resume.pdf'),
      );

      expectNotSubmitted();
      expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
    });

    it('attaches both resume and cover letter to their own folders', async () => {
      const jobApplication = createJobApplication();
      const resume = createFile('resume.pdf');
      const coverLetter = createFile('cover-letter.pdf');
      mockCreatePublic(jobApplication);
      mockSuccessfulUploads();

      const result = await service.saveJobApplication(
        createDto,
        resume,
        coverLetter,
      );

      expect(fileUploadService.upload).toHaveBeenCalledTimes(2);
      expect(fileUploadService.upload).toHaveBeenCalledWith(
        resume,
        FileUploadFolderEnum.RESUMES,
      );
      expect(fileUploadService.upload).toHaveBeenCalledWith(
        coverLetter,
        FileUploadFolderEnum.COVER_LETTERS,
      );
      expect(result.resumeId).toBe('attachment-resume.pdf');
      expect(result.coverLetterId).toBe('attachment-cover-letter.pdf');
    });

    it('leaves resumeId null when the upload returns no url', async () => {
      const jobApplication = createJobApplication();
      mockCreatePublic(jobApplication);
      fileUploadService.upload.mockResolvedValue(mockFailedUpload);

      const result = await service.saveJobApplication(
        createDto,
        createFile('resume.pdf'),
      );

      expect(jobAttachmentsService.create).not.toHaveBeenCalled();
      expect(result.resumeId).toBeNull();
    });
  });

  describe('guest applications with a verified email', () => {
    const TOKEN = 'application-token';

    beforeEach(() => {
      contactsService.existsVerifiedAccountByEmail.mockResolvedValue(true);
      jwtService.verifyAsync.mockResolvedValue({ id: JOB_APPLICATION_ID });
    });

    it('rejects a guest save before saving or uploading anything', async () => {
      await expect(
        service.saveJobApplicationPublic(createDto, createFile('resume.pdf')),
      ).rejects.toThrow(ConflictException);

      expect(contactsService.existsVerifiedAccountByEmail).toHaveBeenCalledWith(
        createDto.email,
      );
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobApplicationRepository.createPublic).not.toHaveBeenCalled();
    });

    it('rejects a guest update that sets a verified email', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({ contactId: null, email: 'guest@test.com' }),
      );

      await expect(
        service.updatePublicJobApplication(JOB_APPLICATION_ID, {
          token: TOKEN,
          email: 'verified@test.com',
        }),
      ).rejects.toThrow(ConflictException);

      expect(contactsService.existsVerifiedAccountByEmail).toHaveBeenCalledWith(
        'verified@test.com',
      );
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
    });

    it('rejects a guest update of a draft that already has a verified email', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({ contactId: null, email: 'verified@test.com' }),
      );

      await expect(
        service.updatePublicJobApplication(JOB_APPLICATION_ID, {
          token: TOKEN,
          firstName: 'Irshad',
        }),
      ).rejects.toThrow(ConflictException);

      expect(contactsService.existsVerifiedAccountByEmail).toHaveBeenCalledWith(
        'verified@test.com',
      );
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
    });

    it('skips the lookup when there is no email', async () => {
      await expect(
        service.checkNotVerifiedAccountEmail(null),
      ).resolves.toBeUndefined();
      await expect(
        service.checkNotVerifiedAccountEmail(''),
      ).resolves.toBeUndefined();

      expect(
        contactsService.existsVerifiedAccountByEmail,
      ).not.toHaveBeenCalled();
    });
  });

  describe('discard', () => {
    it('deletes the files of the removed attachments', async () => {
      jobApplicationRepository.removeWithAttachments.mockResolvedValue([
        'https://cdn.test/resume.pdf',
      ]);
      fileUploadService.deleteMany.mockResolvedValue(undefined);

      await service.discard(JOB_APPLICATION_ID);

      expect(
        jobApplicationRepository.removeWithAttachments,
      ).toHaveBeenCalledWith(JOB_APPLICATION_ID);
      expect(fileUploadService.deleteMany).toHaveBeenCalledWith([
        'https://cdn.test/resume.pdf',
      ]);
    });

    it('does not touch storage when no file is left to delete', async () => {
      jobApplicationRepository.removeWithAttachments.mockResolvedValue([]);

      await service.discard(JOB_APPLICATION_ID);

      expect(fileUploadService.deleteMany).not.toHaveBeenCalled();
    });

    it('still succeeds when deleting the files fails', async () => {
      jobApplicationRepository.removeWithAttachments.mockResolvedValue([
        'https://cdn.test/resume.pdf',
      ]);
      fileUploadService.deleteMany.mockRejectedValue(new Error('storage down'));

      await expect(
        service.discard(JOB_APPLICATION_ID),
      ).resolves.toBeUndefined();
    });
  });

  describe('updateJobApplication', () => {
    // Its resume from the resume upload, kept when an update sends no file.
    const createDraft = (overrides: Partial<JobApplicationEntity> = {}) =>
      createJobApplication({ resumeId: 'current-resume', ...overrides });
    const updateDto: UpdateJobApplicationDto = {
      firstName: 'Irshad',
    };

    const existingApplication = () =>
      createDraft({
        email: 'irshad.kurawale@gmail.com',
        primaryMobile: '5432987654',
      });

    describe('ownership', () => {
      const other = { ...createMock<ContactEntity>(), contactId: 'other-1' };

      const update = (
        application: JobApplicationEntity,
        contact: ContactEntity,
      ) => {
        jobApplicationRepository.findById.mockResolvedValue(application);
        mockUpdatePublic(application);

        return service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          contact,
        );
      };

      it('lets the logged-in owner update', async () => {
        await update(createDraft(), OWNER);

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
      });

      it("refuses another candidate's application", async () => {
        await expect(update(createDraft(), other)).rejects.toThrow(
          ForbiddenException,
        );
        expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
      });

      it('refuses a guest application (not linked to any candidate)', async () => {
        await expect(
          update(createDraft({ contactId: null }), OWNER),
        ).rejects.toThrow(ForbiddenException);
        expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
      });

      it('never changes the owner', async () => {
        await update(createDraft(), OWNER);

        expect(
          jobApplicationRepository.updatePublic.mock.calls[0][1],
        ).not.toHaveProperty('contactId');
      });
    });

    it('throws NotFoundException when the application does not exist', async () => {
      jobApplicationRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationRepository.findConflicting).not.toHaveBeenCalled();
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
    });

    it('throws ConflictException when the application is already submitted', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createDraft({ status: JobApplicationStatusEnum.APPLIED }),
      );

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(ConflictException);
      expect(jobApplicationRepository.findConflicting).not.toHaveBeenCalled();
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expectNotSubmitted();
    });

    it('keeps the application a draft when the job has screening questions', async () => {
      const jobApplication = createDraft();
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockUpdatePublic(jobApplication);
      mockJobHasScreeningQuestions();

      const result = await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        undefined,
        undefined,
        OWNER,
      );

      expect(jobScreeningQuestionsService.findByJobId).toHaveBeenCalledWith(
        JOB_ID,
      );
      expectNotSubmitted();
      expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
    });

    describe('incomplete drafts', () => {
      // A draft from a resume upload whose parsing failed.
      const incompleteApplication = () =>
        createDraft({
          firstName: null,
          lastName: null,
          email: null,
          primaryMobile: null,
        });

      it('saves it as a draft without submitting it', async () => {
        const jobApplication = incompleteApplication();
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        mockSuccessfulUploads();

        const result = await service.updateJobApplication(
          JOB_APPLICATION_ID,
          {},
          createFile('resume.pdf'),
          undefined,
          OWNER,
        );

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
        expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
      });

      it('lists every missing field when asked to check it', async () => {
        const error = await service
          .checkIsComplete({
            firstName: 'Irshad',
            lastName: null,
            email: null,
            primaryMobile: null,
            hasResume: true,
          })
          .catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(BadRequestException);
        const { message } = (error as BadRequestException).getResponse() as {
          message: string[];
        };
        expect(message.some((text) => text.includes('lastName'))).toBe(true);
        expect(message.some((text) => text.includes('email'))).toBe(true);
        expect(message.some((text) => text.includes('primaryMobile'))).toBe(
          true,
        );
        expect(message.some((text) => text.includes('firstName'))).toBe(false);
      });

      it('submits once the update supplies the missing fields', async () => {
        const jobApplication = incompleteApplication();
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          {
            firstName: 'Irshad',
            lastName: 'Kurawale',
            email: 'irshad.kurawale@gmail.com',
            primaryMobile: '5432987654',
          },
          undefined,
          undefined,
          OWNER,
        );

        expectSubmitted();
      });

      it('does not record or notify again when an overlapping request submitted it first', async () => {
        const jobApplication = createDraft({
          email: 'irshad.kurawale@gmail.com',
          primaryMobile: '5432987654',
        });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        // The other request submits it while this one is saving.
        const save =
          jobApplicationRepository.updatePublic.getMockImplementation();
        jobApplicationRepository.updatePublic.mockImplementation(
          async (...args) => {
            if (save == null) {
              throw new Error('updatePublic is not mocked');
            }
            const saved = await save(...args);
            jobApplication.status = JobApplicationStatusEnum.APPLIED;

            return saved;
          },
        );

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          OWNER,
        );

        expect(jobApplicationRepository.submit).toHaveBeenCalled();
        expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
        expect(
          jobApplicationNotificationsService.notifySubmitted,
        ).not.toHaveBeenCalled();
      });

      it('keeps a stored value the apply form would not accept as a draft', async () => {
        const jobApplication = createDraft({ email: 'not-an-email' });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          OWNER,
        );

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
      });

      it('keeps it a draft without a resume', async () => {
        const jobApplication = createDraft({ resumeId: null });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          OWNER,
        );

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
      });

      it('requires a resume when asked to check it', async () => {
        await expect(
          service.checkIsComplete({
            firstName: 'Irshad',
            lastName: 'Kurawale',
            email: 'irshad.kurawale@gmail.com',
            primaryMobile: '5432987654',
            hasResume: false,
          }),
        ).rejects.toMatchObject({
          response: { message: ['Resume is required'] },
        });
      });

      it('submits it without a stored resume when the update uploads one', async () => {
        const jobApplication = createDraft({ resumeId: null });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        mockSuccessfulUploads();

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        );

        expectSubmitted();
      });

      it('saves it as a draft when the job has screening questions', async () => {
        const jobApplication = incompleteApplication();
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        mockJobHasScreeningQuestions();

        const result = await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          OWNER,
        );

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
        expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
      });

      it("keeps a guest's incomplete update as a draft", async () => {
        const jobApplication = createDraft({
          contactId: null,
          firstName: null,
          email: null,
        });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        jwtService.verifyAsync.mockResolvedValue({ id: JOB_APPLICATION_ID });

        await service.updatePublicJobApplication(JOB_APPLICATION_ID, {
          token: 'application-token',
        });

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
      });

      it("keeps a guest's complete update as a draft", async () => {
        const jobApplication = createDraft({ contactId: null });
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        jwtService.verifyAsync.mockResolvedValue({ id: JOB_APPLICATION_ID });

        const result = await service.updatePublicJobApplication(
          JOB_APPLICATION_ID,
          { token: 'application-token', firstName: 'Irshad' },
        );

        expect(jobApplicationRepository.updatePublic).toHaveBeenCalled();
        expectNotSubmitted();
        expect(result.status).toBe(JobApplicationStatusEnum.DRAFT);
      });

      it('keeps it a draft when a screening question is added while it saves', async () => {
        const jobApplication = createDraft({});
        jobApplicationRepository.findById.mockResolvedValue(jobApplication);
        mockUpdatePublic(jobApplication);
        // The employer adds a question while the update is being saved.
        const save =
          jobApplicationRepository.updatePublic.getMockImplementation();
        jobApplicationRepository.updatePublic.mockImplementation((...args) => {
          mockJobHasScreeningQuestions();
          if (save == null) {
            throw new Error('updatePublic is not mocked');
          }
          return save(...args);
        });

        await service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined,
          undefined,
          OWNER,
        );

        expectNotSubmitted();
      });
    });

    it('checks conflicts against the stored values for fields not being updated', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      mockUpdatePublic(existingApplication());

      await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        undefined,
        undefined,
        OWNER,
      );

      expect(jobApplicationRepository.findConflicting).toHaveBeenCalledWith({
        jobId: JOB_ID,
        email: 'irshad.kurawale@gmail.com',
        primaryMobile: '5432987654',
        ignoreId: JOB_APPLICATION_ID,
      });
    });

    it('checks conflicts against the new values for fields being updated', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      mockUpdatePublic(existingApplication());

      await service.updateJobApplication(
        JOB_APPLICATION_ID,
        { email: 'new.email@gmail.com', primaryMobile: '9876543210' },
        undefined,
        undefined,
        OWNER,
      );

      expect(jobApplicationRepository.findConflicting).toHaveBeenCalledWith({
        jobId: JOB_ID,
        email: 'new.email@gmail.com',
        primaryMobile: '9876543210',
        ignoreId: JOB_APPLICATION_ID,
      });
    });

    it('throws ConflictException when another application matches', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      jobApplicationRepository.findConflicting.mockResolvedValue(
        createDraft({ jobApplicationId: 'other-application' }),
      );

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(ConflictException);
      expect(jobApplicationRepository.updatePublic).not.toHaveBeenCalled();
      expect(fileUploadService.upload).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the application is removed before saving', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      jobApplicationRepository.updatePublic.mockResolvedValue(undefined);

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('updates without uploading when no files are given', async () => {
      const jobApplication = createDraft({
        resumeId: 'existing-resume',
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockUpdatePublic(jobApplication);

      const result = await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        undefined,
        undefined,
        OWNER,
      );

      expect(jobApplicationRepository.updatePublic).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        updateDto,
        {},
        expect.any(Function),
        false,
      );
      expectSubmitted();
      expect(fileUploadService.upload).not.toHaveBeenCalled();
      expect(jobAttachmentsService.softDelete).not.toHaveBeenCalled();
      expect(result.resumeId).toBe('existing-resume');
    });

    it('notifies with the submitted application loaded after the update', async () => {
      const submittedApplication = createDraft({
        firstName: 'Irshad',
      });
      jobApplicationRepository.findById
        .mockResolvedValueOnce(existingApplication())
        .mockResolvedValueOnce(submittedApplication);
      mockUpdatePublic(submittedApplication);

      await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        undefined,
        undefined,
        OWNER,
      );

      expect(
        jobApplicationNotificationsService.notifySubmitted,
      ).toHaveBeenCalledWith(submittedApplication);
    });

    it('does not notify when the application is removed before saving', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      jobApplicationRepository.updatePublic.mockResolvedValue(undefined);

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          undefined as unknown as Express.Multer.File,
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(NotFoundException);
      expect(
        jobApplicationNotificationsService.notifySubmitted,
      ).not.toHaveBeenCalled();
    });

    it('soft deletes the previous resume and cover letter when replaced', async () => {
      const jobApplication = createDraft({
        resumeId: 'old-resume',
        coverLetterId: 'old-cover-letter',
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockUpdatePublic(jobApplication);
      mockSuccessfulUploads();

      const result = await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        createFile('resume.pdf'),
        createFile('cover-letter.pdf'),
        OWNER,
      );

      expect(jobAttachmentsService.softDelete).toHaveBeenCalledWith(
        'old-resume',
      );
      expect(jobAttachmentsService.softDelete).toHaveBeenCalledWith(
        'old-cover-letter',
      );
      expect(result.resumeId).toBe('attachment-resume.pdf');
      expect(result.coverLetterId).toBe('attachment-cover-letter.pdf');
    });

    it('keeps the existing cover letter when only the resume is replaced', async () => {
      const jobApplication = createDraft({
        resumeId: 'old-resume',
        coverLetterId: 'old-cover-letter',
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockUpdatePublic(jobApplication);
      mockSuccessfulUploads();

      const result = await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        createFile('resume.pdf'),
        undefined,
        OWNER,
      );

      expect(jobAttachmentsService.softDelete).toHaveBeenCalledTimes(1);
      expect(jobAttachmentsService.softDelete).toHaveBeenCalledWith(
        'old-resume',
      );
      expect(result.resumeId).toBe('attachment-resume.pdf');
      expect(result.coverLetterId).toBe('old-cover-letter');
    });

    it('rejects it, keeping the current resume, when another request submitted it before the save', async () => {
      // Read as a draft at first; submitted by the time the row is locked.
      jobApplicationRepository.findById.mockResolvedValue(
        createDraft({ resumeId: 'old-resume' }),
      );
      mockUpdatePublic(
        createDraft({
          resumeId: 'old-resume',
          status: JobApplicationStatusEnum.APPLIED,
        }),
      );
      mockSuccessfulUploads();

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(ConflictException);

      // The upload it made is discarded; the current resume is untouched.
      expect(jobAttachmentsService.softDelete).toHaveBeenCalledTimes(1);
      expect(jobAttachmentsService.softDelete).toHaveBeenCalledWith(
        'attachment-resume.pdf',
      );
      expectNotSubmitted();
    });

    it('discards the uploaded attachments when the application is removed before saving', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        existingApplication(),
      );
      jobApplicationRepository.updatePublic.mockResolvedValue(undefined);
      mockSuccessfulUploads();

      await expect(
        service.updateJobApplication(
          JOB_APPLICATION_ID,
          updateDto,
          createFile('resume.pdf'),
          undefined,
          OWNER,
        ),
      ).rejects.toThrow(NotFoundException);
      expect(jobAttachmentsService.softDelete).toHaveBeenCalledWith(
        'attachment-resume.pdf',
      );
    });

    it('keeps the existing resume when the replacement upload fails', async () => {
      const jobApplication = createDraft({ resumeId: 'old-resume' });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockUpdatePublic(jobApplication);
      fileUploadService.upload.mockResolvedValue(mockFailedUpload);

      const result = await service.updateJobApplication(
        JOB_APPLICATION_ID,
        updateDto,
        createFile('resume.pdf'),
        undefined,
        OWNER,
      );

      expect(jobAttachmentsService.create).not.toHaveBeenCalled();
      expect(jobAttachmentsService.softDelete).not.toHaveBeenCalled();
      expect(result.resumeId).toBe('old-resume');
    });
  });

  // The real owner shape, so each test can assert what reaches the repository.
  const useEmployerJobOwner = () =>
    jobsService.getEmployerJobOwner.mockImplementation((employer) =>
      Promise.resolve({
        schoolId: employer.schoolId,
        managerId: employer.contactId,
      }),
    );

  describe('saveJobApplicationPublic contact sync', () => {
    const CONTACT_ID = 'guest-contact-1';
    const LINKEDIN_URL = 'https://linkedin.com/in/irshad';

    // A complete guest application: no contact yet, a resume, and no lists
    // or address to copy, so only the contact fields are written.
    const createGuestApplication = () =>
      createJobApplication({
        contactId: null,
        resumeId: 'resume-1',
        gender: null,
        linkedinUrl: LINKEDIN_URL,
        educations: [],
        employmentHistories: [],
        certifications: [],
        address: null,
      });

    const createGuestContact = (
      overrides: Record<string, unknown> = {},
    ): ContactEntity =>
      ({
        contactId: CONTACT_ID,
        lastName: 'Kurawale',
        gender: null,
        linkedinUrl: null,
        emails: [{ email: createDto.email, verifiedAt: null }],
        mobiles: [],
        ...overrides,
      }) as unknown as ContactEntity;

    const saveAsGuest = async () => {
      mockCreatePublic(createGuestApplication());
      mockSuccessfulUploads();

      return service.saveJobApplicationPublic(
        createDto,
        createFile('resume.pdf'),
      );
    };

    beforeEach(() => {
      contactsService.findConflictingContacts.mockResolvedValue([]);
    });

    describe('when no contact has the email', () => {
      beforeEach(() => {
        contactsService.findByEmail.mockResolvedValue(null);
        contactsService.createApplicantContact.mockResolvedValue(
          createGuestContact(),
        );
      });

      it('creates a contact and links the application to it', async () => {
        await saveAsGuest();

        expect(contactsService.createApplicantContact).toHaveBeenCalledWith({
          firstName: createDto.firstName,
          lastName: createDto.lastName,
          email: createDto.email,
          mobile: createDto.primaryMobile,
          linkedinUrl: LINKEDIN_URL,
        });
        expect(jobApplicationRepository.setContactId).toHaveBeenCalledWith(
          expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
          expect.objectContaining({ contactId: CONTACT_ID }),
        );
      });

      it('creates the contact without a mobile or LinkedIn URL another contact has', async () => {
        contactsService.findConflictingContacts.mockResolvedValue([
          createGuestContact({
            contactId: 'other-1',
            mobiles: [{ mobile: createDto.primaryMobile }],
          }),
          createGuestContact({
            contactId: 'other-2',
            linkedinUrl: LINKEDIN_URL,
          }),
        ]);

        await saveAsGuest();

        expect(contactsService.findConflictingContacts).toHaveBeenCalledWith(
          { mobiles: [createDto.primaryMobile], linkedinUrl: LINKEDIN_URL },
          undefined,
        );
        expect(contactsService.createApplicantContact).toHaveBeenCalledWith({
          firstName: createDto.firstName,
          lastName: createDto.lastName,
          email: createDto.email,
        });
        expect(jobApplicationRepository.setContactId).toHaveBeenCalled();
      });
    });

    describe('when a guest contact has the email', () => {
      beforeEach(() => {
        contactsService.findByEmail.mockResolvedValue(createGuestContact());
      });

      it('links the application and queues the contact sync', async () => {
        await saveAsGuest();

        expect(jobApplicationRepository.setContactId).toHaveBeenCalledWith(
          expect.objectContaining({ jobApplicationId: JOB_APPLICATION_ID }),
          expect.objectContaining({ contactId: CONTACT_ID }),
        );
        expect(jobApplicationQueue.add).toHaveBeenCalledWith(
          JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
          { contactId: CONTACT_ID, jobApplicationId: JOB_APPLICATION_ID },
        );
      });

      it('leaves the sync itself to the queue', async () => {
        await saveAsGuest();

        expect(contactsService.createApplicantContact).not.toHaveBeenCalled();
        expect(contactsService.update).not.toHaveBeenCalled();
        expect(mobileNumbersService.create).not.toHaveBeenCalled();
      });

      it('still saves when queueing the sync fails', async () => {
        jobApplicationQueue.add.mockRejectedValue(new Error('redis down'));

        await expect(saveAsGuest()).resolves.toBeDefined();
        expect(jobApplicationRepository.setContactId).toHaveBeenCalled();
      });
    });

    it('links and queues the sync for a contact with a verified email on another address', async () => {
      contactsService.findByEmail.mockResolvedValue(
        createGuestContact({
          emails: [
            { email: createDto.email, verifiedAt: null },
            { email: 'owner@test.com', verifiedAt: new Date() },
          ],
        }),
      );

      await saveAsGuest();

      expect(jobApplicationRepository.setContactId).toHaveBeenCalled();
      expect(jobApplicationQueue.add).toHaveBeenCalledWith(
        JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
        { contactId: CONTACT_ID, jobApplicationId: JOB_APPLICATION_ID },
      );
    });

    // The update links the existing contact in its own transaction.
    it('syncs the contact the guest update linked', async () => {
      const jobApplication = createGuestApplication();
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      jobApplicationRepository.updatePublic.mockResolvedValue({
        jobApplication,
        replacedAttachmentIds: [],
        linkedContactId: CONTACT_ID,
      });
      jobApplicationRepository.findByIdWithAttachments.mockResolvedValue({
        ...jobApplication,
        contactId: CONTACT_ID,
      });
      jwtService.verifyAsync.mockResolvedValue({ id: JOB_APPLICATION_ID });

      await service.updatePublicJobApplication(JOB_APPLICATION_ID, {
        token: 'application-token',
        linkedinUrl: LINKEDIN_URL,
      });

      expect(jobApplicationRepository.updatePublic).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        expect.anything(),
        {},
        expect.any(Function),
        true,
      );
      expect(contactsService.findByEmail).not.toHaveBeenCalled();
      expect(jobApplicationRepository.setContactId).not.toHaveBeenCalled();
      expect(jobApplicationQueue.add).toHaveBeenCalledWith(
        JobApplicationQueueActionEnum.SYNC_CANDIDATE_CHILDREN,
        { contactId: CONTACT_ID, jobApplicationId: JOB_APPLICATION_ID },
      );
    });

    // The queued job: fills in the guest contact's blanks.
    describe('syncGuestCandidateById', () => {
      const syncFromQueue = () =>
        contactSyncService.syncGuestCandidateById({
          contactId: CONTACT_ID,
          jobApplicationId: JOB_APPLICATION_ID,
        });

      // createOrSyncContact links the application before queueing the job.
      const mockStored = (contact: ContactEntity) => {
        contactsService.findOneById.mockResolvedValue(contact);
        jobApplicationRepository.findDetailsById.mockResolvedValue({
          ...createGuestApplication(),
          contactId: CONTACT_ID,
        });
      };

      it('fills in its blank mobile and LinkedIn URL', async () => {
        mockStored(createGuestContact());

        await syncFromQueue();

        expect(contactsService.findConflictingContacts).toHaveBeenCalledWith(
          { mobiles: [createDto.primaryMobile], linkedinUrl: LINKEDIN_URL },
          CONTACT_ID,
        );
        expect(contactsService.update).toHaveBeenCalledWith(CONTACT_ID, {
          linkedinUrl: LINKEDIN_URL,
        });
        expect(mobileNumbersService.create).toHaveBeenCalledWith({
          contactId: CONTACT_ID,
          mobile: createDto.primaryMobile,
          verified: false,
        });
      });

      it('skips a mobile and LinkedIn URL another contact has', async () => {
        mockStored(createGuestContact());
        contactsService.findConflictingContacts.mockResolvedValue([
          createGuestContact({
            contactId: 'other-1',
            linkedinUrl: LINKEDIN_URL,
            mobiles: [{ mobile: createDto.primaryMobile }],
          }),
        ]);

        await syncFromQueue();

        expect(contactsService.update).not.toHaveBeenCalled();
        expect(mobileNumbersService.create).not.toHaveBeenCalled();
      });

      it("keeps the contact's own mobile and LinkedIn URL", async () => {
        mockStored(
          createGuestContact({
            linkedinUrl: 'https://linkedin.com/in/existing',
            mobiles: [{ mobile: '1112223333' }],
          }),
        );

        await syncFromQueue();

        expect(contactsService.findConflictingContacts).toHaveBeenCalledWith(
          { mobiles: undefined, linkedinUrl: undefined },
          CONTACT_ID,
        );
        expect(contactsService.update).not.toHaveBeenCalled();
        expect(mobileNumbersService.create).not.toHaveBeenCalled();
      });

      it('throws NotFoundException when the application is gone', async () => {
        contactsService.findOneById.mockResolvedValue(createGuestContact());
        jobApplicationRepository.findDetailsById.mockResolvedValue(null);

        await expect(syncFromQueue()).rejects.toThrow(NotFoundException);
        expect(contactsService.update).not.toHaveBeenCalled();
      });

      it('lets a failed write throw, so the queue retries it', async () => {
        mockStored(createGuestContact());
        contactsService.update.mockRejectedValue(new Error('update failed'));

        await expect(syncFromQueue()).rejects.toThrow('update failed');
      });
    });
  });

  describe('submitCandidateApplication', () => {
    const other = { ...createMock<ContactEntity>(), contactId: 'other-1' };

    const mockDraft = (overrides: Partial<JobApplicationEntity> = {}) => {
      const jobApplication = createJobApplication({
        resumeId: 'current-resume',
        ...overrides,
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      mockSubmitOn(jobApplication);
      jobApplicationRepository.findCandidateApplicationDetails.mockResolvedValue(
        jobApplication,
      );
      jobScreeningQuestionsService.findAnsweredForCandidate.mockResolvedValue(
        [],
      );
      jobApplicationActivitiesService.findCandidateTimeline.mockResolvedValue(
        [],
      );

      return jobApplication;
    };

    it("submits the candidate's complete draft", async () => {
      mockDraft();

      const result = await service.submitCandidateApplication(
        OWNER,
        JOB_APPLICATION_ID,
      );

      expectSubmitted();
      expect(result.status).toBe(JobApplicationStatusEnum.APPLIED);
    });

    it("refuses another candidate's application", async () => {
      mockDraft();

      await expect(
        service.submitCandidateApplication(other, JOB_APPLICATION_ID),
      ).rejects.toThrow(ForbiddenException);
      expectNotSubmitted();
    });

    it('refuses an application already submitted', async () => {
      mockDraft({ status: JobApplicationStatusEnum.APPLIED });

      await expect(
        service.submitCandidateApplication(OWNER, JOB_APPLICATION_ID),
      ).rejects.toThrow(ConflictException);
      expectNotSubmitted();
    });

    it('refuses an incomplete draft', async () => {
      mockDraft({ resumeId: null, email: null });

      await expect(
        service.submitCandidateApplication(OWNER, JOB_APPLICATION_ID),
      ).rejects.toThrow(BadRequestException);
      expectNotSubmitted();
    });

    it('refuses a draft whose job has screening questions', async () => {
      mockDraft();
      mockJobHasScreeningQuestions();

      await expect(
        service.submitCandidateApplication(OWNER, JOB_APPLICATION_ID),
      ).rejects.toThrow(BadRequestException);
      expectNotSubmitted();
    });

    it('throws ConflictException when an overlapping request submitted it first', async () => {
      mockDraft();
      jobApplicationRepository.submit.mockResolvedValue(false);

      await expect(
        service.submitCandidateApplication(OWNER, JOB_APPLICATION_ID),
      ).rejects.toThrow(ConflictException);
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });
  });

  describe('findRecentApplicants', () => {
    beforeEach(useEmployerJobOwner);

    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      jobId: JOB_ID,
      firstName: 'Irshad',
      middleName: null,
      lastName: 'Kurawale',
      appliedAt: new Date('2026-10-01T10:30:00.000Z'),
      status: JobApplicationStatusEnum.APPLIED,
      job: {
        jobId: JOB_ID,
        title: 'Special Education Teacher',
      },
    } as unknown as JobApplicationEntity;

    it("returns the employer's school applications as the repository loads them", async () => {
      const dto = { page: 2, limit: 1 };
      jobApplicationRepository.findRecentApplicants.mockResolvedValue([
        [jobApplication],
        3,
      ]);

      const result = await service.findRecentApplicants(
        { schoolId: 'school-1', contactId: 'contact-1' } as ContactEntity,
        dto,
      );

      expect(
        jobApplicationRepository.findRecentApplicants,
      ).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
      expect(result).toEqual({ data: [jobApplication], total: 3 });
    });

    it('queries the jobs an employer without a school posted', async () => {
      jobApplicationRepository.findRecentApplicants.mockResolvedValue([[], 0]);

      await service.findRecentApplicants(
        { schoolId: null, contactId: 'contact-1' } as ContactEntity,
        {},
      );

      expect(
        jobApplicationRepository.findRecentApplicants,
      ).toHaveBeenCalledWith({ schoolId: null, managerId: 'contact-1' }, {});
    });
  });

  describe('findApplicantLocations', () => {
    const employer = {
      schoolId: 'school-1',
      contactId: 'contact-1',
    } as ContactEntity;

    beforeEach(useEmployerJobOwner);

    it("scopes the locations to the employer's jobs", async () => {
      const dto = { jobId: JOB_ID };
      const locations = [
        { city: 'Austin', count: 2 },
        { city: 'Boston', count: 1 },
      ];
      jobApplicationRepository.findApplicantLocations.mockResolvedValue(
        locations.map((location) => ({
          ...location,
          count: String(location.count),
        })),
      );

      await expect(
        service.findApplicantLocations(employer, dto),
      ).resolves.toEqual(locations);
      expect(
        jobApplicationRepository.findApplicantLocations,
      ).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
    });
  });

  describe('countApplicantFilterOptions', () => {
    const employer = {
      schoolId: 'school-1',
      contactId: 'contact-1',
    } as ContactEntity;

    beforeEach(useEmployerJobOwner);

    it('lists every option with zeros filled in and numeric counts', async () => {
      const dto = { jobId: JOB_ID, willingToRelocate: true };
      jobApplicationRepository.countApplicantFilterOptions.mockResolvedValue({
        stage: [
          { value: JobApplicationStatusEnum.APPLIED, count: '10' },
          { value: JobApplicationStatusEnum.HIRED, count: '2' },
        ],
        isAuthorizedToWork: [{ value: false, count: '5' }],
        willingToRelocate: [
          { value: true, count: '10' },
          { value: false, count: '5' },
        ],
        location: [{ value: 'Austin', count: '3' }],
        applicationDate: [
          { value: ApplicationDateFilterEnum.ANY, count: '12' },
          { value: ApplicationDateFilterEnum.LAST_7_DAYS, count: '4' },
        ],
      });

      await expect(
        service.countApplicantFilterOptions(employer, dto),
      ).resolves.toEqual({
        stage: [
          { value: JobApplicationStatusEnum.APPLIED, count: 10 },
          { value: JobApplicationStatusEnum.SHORTLISTED, count: 0 },
          { value: JobApplicationStatusEnum.HIRED, count: 2 },
          { value: JobApplicationStatusEnum.REJECTED, count: 0 },
        ],
        isAuthorizedToWork: [
          { value: true, count: 0 },
          { value: false, count: 5 },
        ],
        willingToRelocate: [
          { value: true, count: 10 },
          { value: false, count: 5 },
        ],
        location: [{ value: 'Austin', count: 3 }],
        applicationDate: [
          { value: ApplicationDateFilterEnum.ANY, count: 12 },
          { value: ApplicationDateFilterEnum.LAST_3_DAYS, count: 0 },
          { value: ApplicationDateFilterEnum.LAST_7_DAYS, count: 4 },
          { value: ApplicationDateFilterEnum.LAST_14_DAYS, count: 0 },
          { value: ApplicationDateFilterEnum.LAST_30_DAYS, count: 0 },
        ],
      });
      expect(
        jobApplicationRepository.countApplicantFilterOptions,
      ).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
    });

    it('rejects a date range that ends before it starts', async () => {
      await expect(
        service.countApplicantFilterOptions(employer, {
          dateFrom: '2026-10-31',
          dateTo: '2026-10-01',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(
        jobApplicationRepository.countApplicantFilterOptions,
      ).not.toHaveBeenCalled();
    });
  });

  describe('findApplicants', () => {
    const employer = {
      schoolId: 'school-1',
      contactId: 'contact-1',
    } as ContactEntity;

    beforeEach(useEmployerJobOwner);

    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      contactId: null,
      firstName: 'Irshad',
      middleName: null,
      lastName: 'Kurawale',
      yearsOfExperience: 4.5,
      status: JobApplicationStatusEnum.SHORTLISTED,
      appliedAt: new Date('2026-10-01T10:30:00.000Z'),
      city: 'Austin',
      state: 'Texas',
      country: null,
      job: {
        jobId: JOB_ID,
        title: 'Special Education Teacher',
      },
    } as unknown as JobApplicationEntity;

    it("returns the employer's school applications as the repository loads them", async () => {
      const dto = { page: 2, limit: 1 };
      jobApplicationRepository.findApplicants.mockResolvedValue([
        [jobApplication],
        3,
      ]);

      const result = await service.findApplicants(employer, dto);

      expect(jobApplicationRepository.findApplicants).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
      expect(result).toEqual({ data: [jobApplication], total: 3 });
    });

    it('queries the jobs an employer without a school posted', async () => {
      jobApplicationRepository.findApplicants.mockResolvedValue([[], 0]);

      await service.findApplicants(
        { schoolId: null, contactId: 'contact-1' } as ContactEntity,
        {},
      );

      expect(jobApplicationRepository.findApplicants).toHaveBeenCalledWith(
        { schoolId: null, managerId: 'contact-1' },
        {},
      );
    });

    it('rejects a date range that ends before it starts', async () => {
      await expect(
        service.findApplicants(employer, {
          dateFrom: '2026-10-02T00:00:00+14:00',
          dateTo: '2026-10-01T23:00:00Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(jobApplicationRepository.findApplicants).not.toHaveBeenCalled();
    });

    it('accepts a timestamp and a day-only bound on the same day', async () => {
      const dto = {
        dateFrom: '2026-10-01T23:30:00-07:00',
        dateTo: '2026-10-01',
      };
      jobApplicationRepository.findApplicants.mockResolvedValue([[], 0]);

      await expect(service.findApplicants(employer, dto)).resolves.toEqual({
        data: [],
        total: 0,
      });
      expect(jobApplicationRepository.findApplicants).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
    });
  });

  describe('findCandidateApplications', () => {
    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      jobId: JOB_ID,
      status: JobApplicationStatusEnum.SHORTLISTED,
      appliedAt: new Date('2026-10-01T10:30:00.000Z'),
      updatedAt: new Date('2026-10-03T08:00:00.000Z'),
      job: {
        jobId: JOB_ID,
        title: 'Special Education Teacher',
        school: { name: 'Meridian School', logoUrl: null },
        address: { city: 'Austin', state: 'Texas' },
      },
    } as unknown as JobApplicationEntity;

    it("returns the candidate's applications as the repository loads them", async () => {
      const dto = {
        status: JobApplicationStatusEnum.SHORTLISTED,
        page: 2,
        limit: 1,
      };
      jobApplicationRepository.findCandidateApplications.mockResolvedValue([
        [jobApplication],
        3,
      ]);

      const result = await service.findCandidateApplications(OWNER, dto);

      expect(
        jobApplicationRepository.findCandidateApplications,
      ).toHaveBeenCalledWith(OWNER_ID, dto);
      expect(result).toEqual({ data: [jobApplication], total: 3 });
    });
  });

  describe('findCandidateApplicationDetails', () => {
    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      contactId: OWNER_ID,
      status: JobApplicationStatusEnum.SHORTLISTED,
      yearsOfExperience: '4.5',
      job: { jobId: JOB_ID, title: 'Special Education Teacher' },
    } as unknown as JobApplicationEntity;
    const screeningQuestion = {
      jobScreeningQuestionId: 'question-1',
      question: 'Are you authorized to work in the United States?',
      applicationAnswers: [{ answerLabel: 'Yes', answerValue: 'true' }],
    } as unknown as JobScreeningQuestionEntity;
    const appliedStep = {
      jobApplicationActivityId: 'activity-1',
      activityType: JobApplicationActivityTypeEnum.APPLIED,
      status: JobApplicationStatusEnum.APPLIED,
    } as JobApplicationActivityEntity;

    it('returns the application with its screening answers and timeline', async () => {
      jobApplicationRepository.findCandidateApplicationDetails.mockResolvedValue(
        jobApplication,
      );
      jobScreeningQuestionsService.findAnsweredForCandidate.mockResolvedValue([
        screeningQuestion,
      ]);
      jobApplicationActivitiesService.findCandidateTimeline.mockResolvedValue([
        appliedStep,
      ]);

      const result = await service.findCandidateApplicationDetails(
        OWNER,
        JOB_APPLICATION_ID,
      );

      expect(
        jobApplicationRepository.findCandidateApplicationDetails,
      ).toHaveBeenCalledWith(OWNER_ID, JOB_APPLICATION_ID);
      expect(
        jobScreeningQuestionsService.findAnsweredForCandidate,
      ).toHaveBeenCalledWith(JOB_APPLICATION_ID);
      expect(
        jobApplicationActivitiesService.findCandidateTimeline,
      ).toHaveBeenCalledWith(JOB_APPLICATION_ID);
      expect(result).toEqual({
        ...jobApplication,
        screeningQuestions: [screeningQuestion],
        timeline: [appliedStep],
      });
    });

    it("throws when the application isn't the candidate's, a draft or missing", async () => {
      jobApplicationRepository.findCandidateApplicationDetails.mockResolvedValue(
        null,
      );
      jobScreeningQuestionsService.findAnsweredForCandidate.mockResolvedValue([
        screeningQuestion,
      ]);
      jobApplicationActivitiesService.findCandidateTimeline.mockResolvedValue([
        appliedStep,
      ]);

      await expect(
        service.findCandidateApplicationDetails(OWNER, JOB_APPLICATION_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findCandidateSimilarJobs', () => {
    it('finds jobs similar to the job of the application', async () => {
      const job = { jobId: JOB_ID, jobCategoryId: 'category-1' } as JobEntity;
      const similarJob = { jobId: 'job-2' } as JobEntity;
      jobApplicationRepository.findCandidateApplicationJob.mockResolvedValue(
        job,
      );
      jobsService.findSimilarJobs.mockResolvedValue({
        data: [similarJob],
        total: 1,
      });

      const result = await service.findCandidateSimilarJobs(
        OWNER,
        JOB_APPLICATION_ID,
        { limit: 3 },
      );

      expect(
        jobApplicationRepository.findCandidateApplicationJob,
      ).toHaveBeenCalledWith(OWNER_ID, JOB_APPLICATION_ID);
      expect(jobsService.findSimilarJobs).toHaveBeenCalledWith(job, {
        limit: 3,
      });
      expect(result).toEqual({ data: [similarJob], total: 1 });
    });

    it("throws without looking up jobs when the application isn't the candidate's", async () => {
      jobApplicationRepository.findCandidateApplicationJob.mockResolvedValue(
        null,
      );

      await expect(
        service.findCandidateSimilarJobs(OWNER, JOB_APPLICATION_ID, {}),
      ).rejects.toThrow(NotFoundException);
      expect(jobsService.findSimilarJobs).not.toHaveBeenCalled();
    });
  });

  describe('countCandidateApplicationsByStatus', () => {
    it('returns the count of each status and their total', async () => {
      jobApplicationRepository.countCandidateApplicationsByStatus.mockResolvedValue(
        [
          { status: JobApplicationStatusEnum.APPLIED, count: '5' },
          { status: JobApplicationStatusEnum.SHORTLISTED, count: '4' },
          { status: JobApplicationStatusEnum.HIRED, count: '2' },
          { status: JobApplicationStatusEnum.REJECTED, count: '4' },
        ],
      );

      const result = await service.countCandidateApplicationsByStatus(OWNER);

      expect(
        jobApplicationRepository.countCandidateApplicationsByStatus,
      ).toHaveBeenCalledWith(OWNER_ID);
      expect(result).toEqual({
        all: 15,
        applied: 5,
        shortlisted: 4,
        hired: 2,
        rejected: 4,
      });
    });

    it('returns 0 for statuses the candidate has no application in', async () => {
      jobApplicationRepository.countCandidateApplicationsByStatus.mockResolvedValue(
        [{ status: JobApplicationStatusEnum.APPLIED, count: '2' }],
      );

      const result = await service.countCandidateApplicationsByStatus(OWNER);

      expect(result).toEqual({
        all: 2,
        applied: 2,
        shortlisted: 0,
        hired: 0,
        rejected: 0,
      });
    });

    it('returns all zeros when the candidate has no applications', async () => {
      jobApplicationRepository.countCandidateApplicationsByStatus.mockResolvedValue(
        [],
      );

      const result = await service.countCandidateApplicationsByStatus(OWNER);

      expect(result).toEqual({
        all: 0,
        applied: 0,
        shortlisted: 0,
        hired: 0,
        rejected: 0,
      });
    });
  });

  describe('findApplicantDetails', () => {
    const employer = {
      schoolId: 'school-1',
      contactId: 'contact-1',
    } as ContactEntity;

    beforeEach(useEmployerJobOwner);

    const resume = {
      jobAttachmentId: 'attachment-1',
      name: 'resume.pdf',
      attachmentUrl: 'https://example.com/resume.pdf',
      mimeType: 'application/pdf',
      size: 102400,
    };

    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      jobId: JOB_ID,
      firstName: 'Irshad',
      yearsOfExperience: '4.5',
      status: JobApplicationStatusEnum.APPLIED,
      contact: {
        contactId: 'contact-1',
        profileUrl: 'https://example.com/p.jpg',
      },
      resume,
      coverLetter: null,
      reviewer: null,
      job: { jobId: JOB_ID, title: 'Special Education Teacher' },
    } as unknown as JobApplicationEntity;

    it('returns the application with its contact and filtered navigation', async () => {
      const owner = { schoolId: 'school-1', managerId: 'contact-1' };
      const dto = {
        stage: JobApplicationStatusEnum.APPLIED,
        dateFrom: '2026-10-01T23:00:00Z',
        dateTo: '2026-10-01T01:00:00Z',
      };
      jobApplicationRepository.findApplicantDetails.mockResolvedValue({
        ...jobApplication,
      });
      jobApplicationRepository.findApplicantNavigation.mockResolvedValue({
        previousJobApplicationId: 'application-1',
        nextJobApplicationId: 'application-3',
        position: 2,
        total: 3,
      });

      const result = await service.findApplicantDetails(
        employer,
        JOB_APPLICATION_ID,
        dto,
      );

      expect(
        jobApplicationRepository.findApplicantDetails,
      ).toHaveBeenCalledWith(owner, JOB_APPLICATION_ID);
      expect(
        jobApplicationRepository.findApplicantNavigation,
      ).toHaveBeenCalledWith(owner, JOB_APPLICATION_ID, dto);
      expect(result).toMatchObject(jobApplication);
      expect(result.navigation).toEqual({
        previousJobApplicationId: 'application-1',
        nextJobApplicationId: 'application-3',
        position: 2,
        total: 3,
      });
    });

    it('rejects reversed days before looking up the application or navigation', async () => {
      await expect(
        service.findApplicantDetails(employer, JOB_APPLICATION_ID, {
          dateFrom: '2026-10-02',
          dateTo: '2026-10-01T23:59:59Z',
        }),
      ).rejects.toThrow('dateFrom must not be after dateTo');
      expect(
        jobApplicationRepository.findApplicantDetails,
      ).not.toHaveBeenCalled();
      expect(
        jobApplicationRepository.findApplicantNavigation,
      ).not.toHaveBeenCalled();
    });
    it("throws NotFoundException when the application is not for the employer's jobs", async () => {
      jobApplicationRepository.findApplicantDetails.mockResolvedValue(null);

      await expect(
        service.findApplicantDetails(employer, JOB_APPLICATION_ID, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it.each([
      [{ dateFrom: '2026-02-30' }],
      [{ dateTo: '2026-13-01T10:00:00Z' }],
    ])('rejects an impossible date %o', async (filters) => {
      await expect(
        service.findApplicantDetails(employer, JOB_APPLICATION_ID, filters),
      ).rejects.toThrow(BadRequestException);
      expect(
        jobApplicationRepository.findApplicantDetails,
      ).not.toHaveBeenCalled();
    });

    it('compares date bounds by calendar day', async () => {
      jobApplicationRepository.findApplicantDetails.mockResolvedValue(null);

      await expect(
        service.findApplicantDetails(employer, JOB_APPLICATION_ID, {
          dateFrom: '2026-10-01T18:00:00Z',
          dateTo: '2026-10-01',
        }),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.findApplicantDetails(employer, JOB_APPLICATION_ID, {
          dateFrom: '2026-10-02',
          dateTo: '2026-10-01T23:59:59Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('queries the jobs an employer without a school posted', async () => {
      jobApplicationRepository.findApplicantDetails.mockResolvedValue(null);

      await expect(
        service.findApplicantDetails(
          { schoolId: null, contactId: 'contact-1' } as ContactEntity,
          JOB_APPLICATION_ID,
          {},
        ),
      ).rejects.toThrow(NotFoundException);
      expect(
        jobApplicationRepository.findApplicantDetails,
      ).toHaveBeenCalledWith(
        { schoolId: null, managerId: 'contact-1' },
        JOB_APPLICATION_ID,
      );
    });
  });

  describe('findApplicantScreeningAnswers', () => {
    beforeEach(useEmployerJobOwner);

    const employer = { schoolId: 'school-1' } as ContactEntity;

    const jobApplication = {
      jobApplicationId: JOB_APPLICATION_ID,
      jobId: JOB_ID,
      status: JobApplicationStatusEnum.APPLIED,
      job: { jobId: JOB_ID, schoolId: 'school-1' },
    } as JobApplicationEntity;

    const booleanQuestion = {
      jobScreeningQuestionId: 'question-1',
      question: 'Are you authorized to work in the US?',
      questionInputType: JobScreeningQuestionInputType.BOOLEAN,
      isRequired: true,
      dealBreaker: true,
      minValue: null,
      maxValue: null,
      options: [],
      idealAnswers: [
        {
          jobScreeningIdealAnswerId: 'ideal-1',
          jobScreeningQuestionId: 'question-1',
          idealAnswer: 'true',
        },
      ],
    } as unknown as JobScreeningQuestionEntity;

    const numericQuestion = {
      jobScreeningQuestionId: 'question-2',
      question: 'How many years of experience do you have?',
      questionInputType: JobScreeningQuestionInputType.NUMERIC,
      isRequired: false,
      dealBreaker: false,
      minValue: 3,
      maxValue: 8,
      options: [],
      idealAnswers: [],
    } as unknown as JobScreeningQuestionEntity;

    const radioOption = {
      jobScreeningQuestionOptionId: 'option-1',
      jobScreeningQuestionId: 'question-3',
      value: 'full_time',
      label: 'Full time',
    };

    const radioQuestion = {
      jobScreeningQuestionId: 'question-3',
      question: 'Which schedule do you prefer?',
      questionInputType: JobScreeningQuestionInputType.RADIO,
      isRequired: true,
      dealBreaker: false,
      minValue: null,
      maxValue: null,
      options: [radioOption],
      idealAnswers: [
        {
          jobScreeningIdealAnswerId: 'ideal-3',
          jobScreeningQuestionId: 'question-3',
          idealAnswer: 'full_time',
        },
      ],
    } as unknown as JobScreeningQuestionEntity;

    const answer = (
      jobScreeningQuestionId: string,
      answerValue: string,
      isIdeal: boolean,
    ) =>
      ({
        jobApplicationQuestionAnswerId: `answer-${jobScreeningQuestionId}-${answerValue}`,
        jobApplicationId: JOB_APPLICATION_ID,
        jobScreeningQuestionId,
        answerLabel: answerValue,
        answerValue,
        isIdeal,
      }) as JobApplicationQuestionAnswerEntity;

    it('loads the answered questions by id with their answers and scores them', async () => {
      const yesAnswer = answer('question-1', 'true', true);
      const rangeAnswer = answer('question-2', '10', false);
      const questions = [
        { ...booleanQuestion, applicationAnswers: [yesAnswer] },
        { ...numericQuestion, applicationAnswers: [rangeAnswer] },
      ] as JobScreeningQuestionEntity[];

      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      jobApplicationRepository.findQuestionAnswers.mockResolvedValue([
        yesAnswer,
        rangeAnswer,
      ]);
      jobScreeningQuestionsService.findByIds.mockResolvedValue(questions);

      const result = await service.findApplicantScreeningAnswers(
        employer,
        JOB_APPLICATION_ID,
      );

      expect(jobApplicationRepository.findQuestionAnswers).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
      );
      expect(jobScreeningQuestionsService.findByIds).toHaveBeenCalledWith(
        ['question-1', 'question-2'],
        JOB_APPLICATION_ID,
      );
      expect(result).toEqual({
        jobApplicationId: JOB_APPLICATION_ID,
        matchScore: {
          percentage: 50,
          matchedQuestions: 1,
          unmatchedQuestions: 1,
          notEvaluatedQuestions: 0,
          totalApplicableQuestions: 2,
        },
        questions,
      });
    });

    it('loads a checkbox question once and matches only when all answers are ideal', async () => {
      const checkboxQuestion = {
        ...radioQuestion,
        jobScreeningQuestionId: 'question-4',
        questionInputType: JobScreeningQuestionInputType.CHECKBOX,
      } as JobScreeningQuestionEntity;
      const idealOption = answer('question-4', 'full_time', true);
      const otherOption = answer('question-4', 'part_time', false);

      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      jobApplicationRepository.findQuestionAnswers.mockResolvedValue([
        idealOption,
        otherOption,
      ]);
      jobScreeningQuestionsService.findByIds.mockResolvedValue([
        { ...checkboxQuestion, applicationAnswers: [idealOption, otherOption] },
      ] as JobScreeningQuestionEntity[]);

      const result = await service.findApplicantScreeningAnswers(
        employer,
        JOB_APPLICATION_ID,
      );

      expect(jobScreeningQuestionsService.findByIds).toHaveBeenCalledWith(
        ['question-4'],
        JOB_APPLICATION_ID,
      );
      expect(result.matchScore.unmatchedQuestions).toBe(1);
    });

    it('does not evaluate an answered question without ideal answers or a range', async () => {
      const openQuestion = {
        ...booleanQuestion,
        jobScreeningQuestionId: 'question-5',
        idealAnswers: [],
      } as unknown as JobScreeningQuestionEntity;
      const openAnswer = answer('question-5', 'false', false);

      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      jobApplicationRepository.findQuestionAnswers.mockResolvedValue([
        openAnswer,
      ]);
      jobScreeningQuestionsService.findByIds.mockResolvedValue([
        { ...openQuestion, applicationAnswers: [openAnswer] },
      ] as JobScreeningQuestionEntity[]);

      const result = await service.findApplicantScreeningAnswers(
        employer,
        JOB_APPLICATION_ID,
      );

      expect(result.matchScore).toEqual({
        percentage: null,
        matchedQuestions: 0,
        unmatchedQuestions: 0,
        notEvaluatedQuestions: 1,
        totalApplicableQuestions: 0,
      });
    });

    it('returns an empty list without loading questions when nothing was answered', async () => {
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);
      jobApplicationRepository.findQuestionAnswers.mockResolvedValue([]);

      await expect(
        service.findApplicantScreeningAnswers(employer, JOB_APPLICATION_ID),
      ).resolves.toEqual({
        jobApplicationId: JOB_APPLICATION_ID,
        matchScore: {
          percentage: null,
          matchedQuestions: 0,
          unmatchedQuestions: 0,
          notEvaluatedQuestions: 0,
          totalApplicableQuestions: 0,
        },
        questions: [],
      });
      expect(jobScreeningQuestionsService.findByIds).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the application does not exist', async () => {
      jobApplicationRepository.findById.mockResolvedValue(null);

      await expect(
        service.findApplicantScreeningAnswers(employer, JOB_APPLICATION_ID),
      ).rejects.toThrow(NotFoundException);
      expect(jobScreeningQuestionsService.findByIds).not.toHaveBeenCalled();
    });

    it("throws NotFoundException when the application belongs to another school's job", async () => {
      jobApplicationRepository.findById.mockResolvedValue({
        ...jobApplication,
        job: { jobId: JOB_ID, schoolId: 'school-2' },
      } as JobApplicationEntity);

      await expect(
        service.findApplicantScreeningAnswers(employer, JOB_APPLICATION_ID),
      ).rejects.toThrow(NotFoundException);
      expect(jobScreeningQuestionsService.findByIds).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a draft application', async () => {
      jobApplicationRepository.findById.mockResolvedValue({
        ...jobApplication,
        status: JobApplicationStatusEnum.DRAFT,
      });

      await expect(
        service.findApplicantScreeningAnswers(employer, JOB_APPLICATION_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws NotFoundException when an employer without a school didn't post the job", async () => {
      jobApplicationRepository.findById.mockResolvedValue({
        ...jobApplication,
        job: { jobId: JOB_ID, schoolId: 'school-2', managerId: 'contact-2' },
      } as JobApplicationEntity);

      await expect(
        service.findApplicantScreeningAnswers(
          { schoolId: null, contactId: 'contact-1' } as ContactEntity,
          JOB_APPLICATION_ID,
        ),
      ).rejects.toThrow(NotFoundException);
      expect(jobScreeningQuestionsService.findByIds).not.toHaveBeenCalled();
    });
  });

  describe('findEmployerApplicationOrFail', () => {
    beforeEach(useEmployerJobOwner);

    const employer = { schoolId: 'school-1' } as ContactEntity;

    it('returns an application of the employer school', async () => {
      const jobApplication = createJobApplication({
        status: JobApplicationStatusEnum.APPLIED,
        job: { ...mockJob, schoolId: 'school-1' },
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);

      await expect(
        service.findEmployerApplicationOrFail(employer, JOB_APPLICATION_ID),
      ).resolves.toBe(jobApplication);
    });

    it.each([
      ['does not exist', null],
      [
        'belongs to another school',
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          job: { ...mockJob, schoolId: 'school-2' },
        }),
      ],
      [
        'is a draft',
        createJobApplication({
          status: JobApplicationStatusEnum.DRAFT,
          job: { ...mockJob, schoolId: 'school-1' },
        }),
      ],
    ])('throws NotFoundException when the application %s', async (_, found) => {
      jobApplicationRepository.findById.mockResolvedValue(found);

      await expect(
        service.findEmployerApplicationOrFail(employer, JOB_APPLICATION_ID),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for a job the employer posted at another school when a school is required', async () => {
      jobsService.getEmployerJobOwner.mockResolvedValue({
        schoolId: 'school-1',
        managerId: null,
      });
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          job: { ...mockJob, schoolId: 'school-2', managerId: 'contact-1' },
        }),
      );

      await expect(
        service.findEmployerApplicationOrFail(
          { schoolId: 'school-1', contactId: 'contact-1' } as ContactEntity,
          JOB_APPLICATION_ID,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns an application of a job the employer posted at another school', async () => {
      const jobApplication = createJobApplication({
        status: JobApplicationStatusEnum.APPLIED,
        job: { ...mockJob, schoolId: 'school-2', managerId: 'contact-1' },
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);

      await expect(
        service.findEmployerApplicationOrFail(
          { schoolId: null, contactId: 'contact-1' } as ContactEntity,
          JOB_APPLICATION_ID,
        ),
      ).resolves.toBe(jobApplication);
    });

    it("throws NotFoundException when an employer without a school didn't post the job", async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          job: { ...mockJob, schoolId: 'school-2', managerId: 'contact-2' },
        }),
      );

      await expect(
        service.findEmployerApplicationOrFail(
          { schoolId: null, contactId: 'contact-1' } as ContactEntity,
          JOB_APPLICATION_ID,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findApplicantsWithDocuments', () => {
    const employer = {
      contactId: 'employer-1',
      schoolId: 'school-1',
    } as ContactEntity;
    const owner = { managerId: 'employer-1', schoolId: 'school-1' };
    const dto = { page: 1, limit: 10 };
    const attachment = (jobAttachmentId: string): JobAttachmentEntity => ({
      ...createMock<JobAttachmentEntity>(),
      jobAttachmentId,
      name: `${jobAttachmentId}.pdf`,
      attachmentUrl: `https://cdn.test/${jobAttachmentId}.pdf`,
      mimeType: 'application/pdf',
      size: 100,
      createdAt: new Date('2026-11-14T10:30:00.000Z'),
    });

    it("returns every applicant of the employer's jobs with their resume, cover letter and certifications", async () => {
      jobsService.getEmployerJobOwner.mockResolvedValue(owner);
      jobApplicationRepository.findApplicantsWithDocuments.mockResolvedValue([
        [
          createJobApplication({
            firstName: 'Jordan',
            lastName: 'Taylor',
            email: 'jordan@example.com',
            appliedAt: new Date('2026-11-01T00:00:00.000Z'),
            job: { ...mockJob, title: 'Teacher' },
            resume: attachment('resume-1'),
            coverLetter: attachment('cover-1'),
            certifications: [
              {
                ...createMock<JobCertificationEntity>(),
                jobCertificationId: 'certification-1',
                certificationArea: 'Special Education',
                areaType: {
                  ...createMock<CertificationAreaTypeEntity>(),
                  name: 'Standard',
                },
                certificateId: 'CERT-1',
                issueDate: null,
                expirationDate: null,
                doesNotExpire: true,
              },
            ],
          }),
          createJobApplication({
            jobApplicationId: 'application-2',
            job: { ...mockJob, title: 'Teacher' },
            resume: attachment('resume-2'),
            coverLetter: null,
            certifications: null,
          }),
        ],
        2,
      ]);

      const { data, total } = await service.findApplicantsWithDocuments(
        employer,
        dto,
      );

      expect(
        jobApplicationRepository.findApplicantsWithDocuments,
      ).toHaveBeenCalledWith(owner, dto);
      expect(total).toBe(2);
      expect(data[0]).toMatchObject({
        jobApplicationId: JOB_APPLICATION_ID,
        firstName: 'Jordan',
        lastName: 'Taylor',
        email: 'jordan@example.com',
        job: { jobId: JOB_ID, title: 'Teacher' },
        certifications: [
          {
            jobCertificationId: 'certification-1',
            certificationArea: 'Special Education',
            certificationAreaType: 'Standard',
            certificateId: 'CERT-1',
            issueDate: null,
            expirationDate: null,
            doesNotExpire: true,
          },
        ],
      });
      expect(data[0].resume).toEqual({
        name: 'resume-1.pdf',
        attachmentUrl: 'https://cdn.test/resume-1.pdf',
        createdAt: new Date('2026-11-14T10:30:00.000Z'),
      });
      expect(data[0].coverLetter?.name).toBe('cover-1.pdf');
      expect(data[1].resume?.name).toBe('resume-2.pdf');
      expect(data[1].coverLetter).toBeNull();
      expect(data[1].certifications).toEqual([]);
    });

    it('returns a cover letter without a resume', async () => {
      jobApplicationRepository.findApplicantsWithDocuments.mockResolvedValue([
        [
          createJobApplication({
            job: mockJob,
            resume: null,
            coverLetter: attachment('cover-1'),
            certifications: [],
          }),
        ],
        1,
      ]);

      const { data } = await service.findApplicantsWithDocuments(employer, dto);

      expect(data[0].resume).toBeNull();
      expect(data[0].coverLetter?.name).toBe('cover-1.pdf');
    });

    it('returns an empty page when the employer has no applicants', async () => {
      jobApplicationRepository.findApplicantsWithDocuments.mockResolvedValue([
        [],
        0,
      ]);

      await expect(
        service.findApplicantsWithDocuments(employer, dto),
      ).resolves.toEqual({ data: [], total: 0 });
    });
  });

  describe('findApplicantActivities', () => {
    beforeEach(useEmployerJobOwner);

    const employer = { schoolId: 'school-1' } as ContactEntity;
    const dto = { page: 1, limit: 10 };

    it('returns the activity history of an application of the employer school', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          job: { ...mockJob, schoolId: 'school-1' },
        }),
      );
      const page = { data: [], total: 0 };
      jobApplicationActivitiesService.findAll.mockResolvedValue(page);

      await expect(
        service.findApplicantActivities(employer, JOB_APPLICATION_ID, dto),
      ).resolves.toBe(page);
      expect(jobApplicationActivitiesService.findAll).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        dto,
      );
    });

    it("doesn't read another school's activity history", async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          job: { ...mockJob, schoolId: 'school-2' },
        }),
      );

      await expect(
        service.findApplicantActivities(employer, JOB_APPLICATION_ID, dto),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationActivitiesService.findAll).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('notifies the candidate with the application as it was before the update', async () => {
      const jobApplication = createJobApplication({
        status: JobApplicationStatusEnum.APPLIED,
        reviewedAt: null,
        remark: null,
      });
      jobApplicationRepository.findById.mockResolvedValue(jobApplication);

      await service.updateStatus(JOB_APPLICATION_ID, {
        status: JobApplicationStatusEnum.REJECTED,
      });

      expect(
        jobApplicationNotificationsService.notifyStatusChanged,
      ).toHaveBeenCalledWith(jobApplication, JobApplicationStatusEnum.REJECTED);
    });

    it('records a review and a status change on the first review', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.APPLIED,
          reviewedAt: null,
          remark: null,
        }),
      );

      await service.updateStatus(JOB_APPLICATION_ID, {
        status: JobApplicationStatusEnum.SHORTLISTED,
        remark: 'Good fit',
      });

      expect(jobApplicationActivitiesService.record).toHaveBeenNthCalledWith(
        1,
        {
          jobApplicationId: JOB_APPLICATION_ID,
          activityType: JobApplicationActivityTypeEnum.REVIEWED,
          description: 'Application reviewed',
          performedBy: null,
        },
      );
      expect(jobApplicationActivitiesService.record).toHaveBeenNthCalledWith(
        2,
        {
          jobApplicationId: JOB_APPLICATION_ID,
          activityType: JobApplicationActivityTypeEnum.STATUS_CHANGED,
          description: 'Moved to Shortlisted',
          status: JobApplicationStatusEnum.SHORTLISTED,
          performedBy: null,
        },
      );
    });

    it('records nothing when an already reviewed application keeps its status', async () => {
      jobApplicationRepository.findById.mockResolvedValue(
        createJobApplication({
          status: JobApplicationStatusEnum.SHORTLISTED,
          reviewedAt: new Date('2026-10-01T00:00:00.000Z'),
          remark: null,
        }),
      );

      await service.updateStatus(JOB_APPLICATION_ID, {
        status: JobApplicationStatusEnum.SHORTLISTED,
      });

      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a missing application', async () => {
      jobApplicationRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateStatus(JOB_APPLICATION_ID, {
          status: JobApplicationStatusEnum.HIRED,
        }),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationRepository.updateStatus).not.toHaveBeenCalled();
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });
  });
});
