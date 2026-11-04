import { createMock } from '@golevelup/ts-jest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobApplicationActivitiesService } from '@/job/job-application-activities/service';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { JobApplicationNoteEntity } from '@/job/job-application-notes/entity';
import { JobApplicationNoteRepository } from '@/job/job-application-notes/repository';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobApplicationNotesService } from './job-application-notes.service';

const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const NOTE_ID = '3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b';

describe('JobApplicationNotesService', () => {
  let service: JobApplicationNotesService;

  const jobApplicationNoteRepository =
    createMock<JobApplicationNoteRepository>();
  const jobApplicationsService = createMock<JobApplicationsService>();
  const jobApplicationActivitiesService =
    createMock<JobApplicationActivitiesService>();

  const author = {
    contactId: 'contact-1',
    schoolId: 'school-1',
  } as ContactEntity;
  const colleague = {
    contactId: 'contact-2',
    schoolId: 'school-1',
  } as ContactEntity;

  const note = (overrides: Partial<JobApplicationNoteEntity> = {}) =>
    ({
      jobApplicationNoteId: NOTE_ID,
      jobApplicationId: JOB_APPLICATION_ID,
      note: 'Initial screen went well.',
      createdBy: author.contactId,
      updatedBy: null,
      ...overrides,
    }) as JobApplicationNoteEntity;

  const notFound = () => new NotFoundException('Job-application not found');

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationNotesService,
        {
          provide: JobApplicationNoteRepository,
          useValue: jobApplicationNoteRepository,
        },
        { provide: JobApplicationsService, useValue: jobApplicationsService },
        {
          provide: JobApplicationActivitiesService,
          useValue: jobApplicationActivitiesService,
        },
      ],
    }).compile();

    service = module.get<JobApplicationNotesService>(
      JobApplicationNotesService,
    );
    jobApplicationsService.findEmployerApplicationOrFail.mockResolvedValue(
      {} as JobApplicationEntity,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a note by the employer and records the activity', async () => {
      const created = note();
      jobApplicationNoteRepository.create.mockResolvedValue(created);
      jobApplicationNoteRepository.findById.mockResolvedValue(created);

      await expect(
        service.create(author, JOB_APPLICATION_ID, {
          note: 'Initial screen went well.',
        }),
      ).resolves.toBe(created);

      expect(
        jobApplicationsService.findEmployerApplicationOrFail,
      ).toHaveBeenCalledWith(author, JOB_APPLICATION_ID);
      expect(jobApplicationNoteRepository.create).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        note: 'Initial screen went well.',
        createdBy: author.contactId,
      });
      expect(jobApplicationActivitiesService.record).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.NOTE_ADDED,
        description: 'Note added',
        performedBy: author.contactId,
        metadata: { jobApplicationNoteId: NOTE_ID },
      });
    });

    it("doesn't add a note to another school's (or a missing) application", async () => {
      jobApplicationsService.findEmployerApplicationOrFail.mockRejectedValue(
        notFound(),
      );

      await expect(
        service.create(author, JOB_APPLICATION_ID, { note: 'x' }),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationNoteRepository.create).not.toHaveBeenCalled();
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns a page of notes for an application of the school', async () => {
      const data = [note()];
      const dto = { page: 1, limit: 10 };
      jobApplicationNoteRepository.findAll.mockResolvedValue([data, 1]);

      await expect(
        service.findAll(colleague, JOB_APPLICATION_ID, dto),
      ).resolves.toEqual({ data, total: 1 });
      expect(jobApplicationNoteRepository.findAll).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        dto,
      );
    });

    it("doesn't list another school's notes", async () => {
      jobApplicationsService.findEmployerApplicationOrFail.mockRejectedValue(
        notFound(),
      );

      await expect(
        service.findAll(author, JOB_APPLICATION_ID, {}),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationNoteRepository.findAll).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('lets the author update the note and records the activity', async () => {
      const existing = note();
      const updated = note({ note: 'Updated', updatedBy: author.contactId });
      jobApplicationNoteRepository.findById
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(updated);

      await expect(
        service.update(author, JOB_APPLICATION_ID, NOTE_ID, {
          note: 'Updated',
        }),
      ).resolves.toBe(updated);

      expect(jobApplicationNoteRepository.findById).toHaveBeenCalledWith(
        JOB_APPLICATION_ID,
        NOTE_ID,
      );
      expect(jobApplicationNoteRepository.update).toHaveBeenCalledWith(
        existing,
        { note: 'Updated', updatedBy: author.contactId },
      );
      expect(jobApplicationActivitiesService.record).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.NOTE_UPDATED,
        description: 'Note updated',
        performedBy: author.contactId,
        metadata: { jobApplicationNoteId: NOTE_ID },
      });
    });

    it('forbids another employer of the school from updating the note', async () => {
      jobApplicationNoteRepository.findById.mockResolvedValue(note());

      await expect(
        service.update(colleague, JOB_APPLICATION_ID, NOTE_ID, { note: 'x' }),
      ).rejects.toThrow(ForbiddenException);
      expect(jobApplicationNoteRepository.update).not.toHaveBeenCalled();
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a missing note (or one of another application)', async () => {
      jobApplicationNoteRepository.findById.mockResolvedValue(null);

      await expect(
        service.update(author, JOB_APPLICATION_ID, NOTE_ID, { note: 'x' }),
      ).rejects.toThrow('Job-application note not found');
      expect(jobApplicationNoteRepository.update).not.toHaveBeenCalled();
    });

    it("doesn't update a note of another school's application", async () => {
      jobApplicationsService.findEmployerApplicationOrFail.mockRejectedValue(
        notFound(),
      );

      await expect(
        service.update(author, JOB_APPLICATION_ID, NOTE_ID, { note: 'x' }),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationNoteRepository.findById).not.toHaveBeenCalled();
      expect(jobApplicationNoteRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('lets the author soft delete the note and records the activity', async () => {
      jobApplicationNoteRepository.findById.mockResolvedValue(note());

      await service.remove(author, JOB_APPLICATION_ID, NOTE_ID);

      expect(jobApplicationNoteRepository.delete).toHaveBeenCalledWith(NOTE_ID);
      expect(jobApplicationActivitiesService.record).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.NOTE_DELETED,
        description: 'Note deleted',
        performedBy: author.contactId,
        metadata: { jobApplicationNoteId: NOTE_ID },
      });
    });

    it('forbids another employer of the school from deleting the note', async () => {
      jobApplicationNoteRepository.findById.mockResolvedValue(note());

      await expect(
        service.remove(colleague, JOB_APPLICATION_ID, NOTE_ID),
      ).rejects.toThrow(ForbiddenException);
      expect(jobApplicationNoteRepository.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a missing note', async () => {
      jobApplicationNoteRepository.findById.mockResolvedValue(null);

      await expect(
        service.remove(author, JOB_APPLICATION_ID, NOTE_ID),
      ).rejects.toThrow(NotFoundException);
      expect(jobApplicationNoteRepository.delete).not.toHaveBeenCalled();
      expect(jobApplicationActivitiesService.record).not.toHaveBeenCalled();
    });
  });
});
