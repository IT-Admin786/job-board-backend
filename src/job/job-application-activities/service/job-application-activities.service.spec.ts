import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationActivityRepository } from '@/job/job-application-activities/repository';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { SortOrderEnum } from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { JobApplicationActivitiesService } from './job-application-activities.service';

const JOB_APPLICATION_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';

describe('JobApplicationActivitiesService', () => {
  let service: JobApplicationActivitiesService;

  const jobApplicationActivityRepository =
    createMock<JobApplicationActivityRepository>();

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobApplicationActivitiesService,
        {
          provide: JobApplicationActivityRepository,
          useValue: jobApplicationActivityRepository,
        },
      ],
    }).compile();

    service = module.get<JobApplicationActivitiesService>(
      JobApplicationActivitiesService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('record', () => {
    it('stores a system activity with a null performer', async () => {
      const saved = {
        jobApplicationActivityId: 'activity-1',
      } as JobApplicationActivityEntity;
      jobApplicationActivityRepository.create.mockResolvedValue(saved);

      await expect(
        service.record({
          jobApplicationId: JOB_APPLICATION_ID,
          activityType: JobApplicationActivityTypeEnum.APPLIED,
          description: 'Application received',
        }),
      ).resolves.toBe(saved);
      expect(jobApplicationActivityRepository.create).toHaveBeenCalledWith({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.APPLIED,
        description: 'Application received',
        status: null,
        performedBy: null,
      });
    });

    it('keeps the status the application moved to when given', async () => {
      await service.record({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.STATUS_CHANGED,
        description: 'Moved to Hired',
        status: JobApplicationStatusEnum.HIRED,
      });

      expect(jobApplicationActivityRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: JobApplicationStatusEnum.HIRED,
        }),
      );
    });

    it('keeps the performer when given', async () => {
      await service.record({
        jobApplicationId: JOB_APPLICATION_ID,
        activityType: JobApplicationActivityTypeEnum.NOTE_ADDED,
        description: 'Note added',
        performedBy: 'contact-1',
      });

      expect(jobApplicationActivityRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          performedBy: 'contact-1',
        }),
      );
    });
  });

  describe('findAll', () => {
    it('returns a page of activities for the job application', async () => {
      const data = [
        { jobApplicationActivityId: 'activity-1' },
      ] as JobApplicationActivityEntity[];
      const dto = { page: 2, limit: 5, sortOrder: SortOrderEnum.ASC };
      jobApplicationActivityRepository.findAllByJobApplicationId.mockResolvedValue(
        [data, 6],
      );

      await expect(service.findAll(JOB_APPLICATION_ID, dto)).resolves.toEqual({
        data,
        total: 6,
      });
      expect(
        jobApplicationActivityRepository.findAllByJobApplicationId,
      ).toHaveBeenCalledWith(JOB_APPLICATION_ID, dto);
    });
  });

  describe('findCandidateTimeline', () => {
    it("returns the repository's timeline for the job application", async () => {
      const steps = [
        {
          jobApplicationActivityId: 'activity-1',
          activityType: JobApplicationActivityTypeEnum.APPLIED,
          status: JobApplicationStatusEnum.APPLIED,
        } as JobApplicationActivityEntity,
      ];
      jobApplicationActivityRepository.findCandidateTimeline.mockResolvedValue(
        steps,
      );

      await expect(
        service.findCandidateTimeline(JOB_APPLICATION_ID),
      ).resolves.toBe(steps);
      expect(
        jobApplicationActivityRepository.findCandidateTimeline,
      ).toHaveBeenCalledWith(JOB_APPLICATION_ID);
    });
  });
});
