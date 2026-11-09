import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfilesService } from '@/job/job-profiles/service';
import { JobProfilesPublicController } from './job-profiles.public.controller';

describe('JobProfilesPublicController', () => {
  let controller: JobProfilesPublicController;
  const jobProfilesService = createMock<JobProfilesService>();

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobProfilesPublicController],
      providers: [
        { provide: JobProfilesService, useValue: jobProfilesService },
      ],
    }).compile();

    controller = module.get<JobProfilesPublicController>(
      JobProfilesPublicController,
    );
  });

  it('lists job profiles without a status filter, so only active ones', async () => {
    const jobProfile = { jobProfileId: 'profile-1' } as JobProfileEntity;
    jobProfilesService.findAll.mockResolvedValue({
      data: [jobProfile],
      total: 1,
    });

    const response = await controller.findAll({ search: 'teacher' });

    expect(jobProfilesService.findAll).toHaveBeenCalledWith({
      search: 'teacher',
    });
    expect(response).toEqual(
      expect.objectContaining({ success: true, data: [jobProfile], total: 1 }),
    );
  });
});
