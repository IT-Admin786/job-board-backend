import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfilesService } from '@/job/job-profiles/service';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateGroupRepository } from '@/job/job-screening-question-template-groups/repository';
import { JobScreeningQuestionTemplateGroupsService } from './job-screening-question-template-groups.service';

const JOB_PROFILE_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const GROUP_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const TEMPLATE_ID = 'b7e2c1d4-5f6a-4b3c-8d9e-0a1b2c3d4e5f';

describe('JobScreeningQuestionTemplateGroupsService', () => {
  let service: JobScreeningQuestionTemplateGroupsService;
  let repository: DeepMocked<JobScreeningQuestionTemplateGroupRepository>;
  let jobProfilesService: DeepMocked<JobProfilesService>;

  const createGroup = (
    overrides: Partial<JobScreeningQuestionTemplateGroupEntity> = {},
  ): JobScreeningQuestionTemplateGroupEntity => ({
    ...createMock<JobScreeningQuestionTemplateGroupEntity>(),
    jobScreeningQuestionTemplateGroupId: GROUP_ID,
    jobProfileId: JOB_PROFILE_ID,
    name: 'Weekend availability',
    description: null,
    items: [],
    ...overrides,
  });

  const item: JobScreeningQuestionTemplateGroupItemEntity = {
    ...createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
    jobScreeningQuestionTemplateGroupId: GROUP_ID,
    jobScreeningQuestionTemplateId: TEMPLATE_ID,
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionTemplateGroupsService,
        {
          provide: JobScreeningQuestionTemplateGroupRepository,
          useValue: createMock<JobScreeningQuestionTemplateGroupRepository>(),
        },
        {
          provide: JobProfilesService,
          useValue: createMock<JobProfilesService>(),
        },
      ],
    }).compile();

    service = module.get(JobScreeningQuestionTemplateGroupsService);
    repository = module.get(JobScreeningQuestionTemplateGroupRepository);
    jobProfilesService = module.get(JobProfilesService);

    jobProfilesService.findById.mockResolvedValue(
      createMock<JobProfileEntity>(),
    );
    repository.existsByName.mockResolvedValue(false);
  });

  describe('findById', () => {
    it('returns the group as the repository loaded it', async () => {
      const loadedGroup = createGroup({ items: [item] });
      repository.findById.mockResolvedValue(loadedGroup);

      const group = await service.findById(GROUP_ID);

      expect(group).toBe(loadedGroup);
    });

    it('throws when the group does not exist', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById(GROUP_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOneById', () => {
    it('throws when the group does not exist', async () => {
      repository.findOneById.mockResolvedValue(null);

      await expect(service.findOneById(GROUP_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates the group', async () => {
      const dto = {
        jobProfileId: JOB_PROFILE_ID,
        name: 'Weekend availability',
      };
      repository.create.mockResolvedValue(createGroup());

      await service.create(dto);

      expect(repository.create).toHaveBeenCalledWith(dto);
    });

    it('rejects a job profile that does not exist', async () => {
      jobProfilesService.findById.mockRejectedValue(new NotFoundException());

      await expect(
        service.create({
          jobProfileId: JOB_PROFILE_ID,
          name: 'Weekend availability',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a name the job profile already uses', async () => {
      repository.existsByName.mockResolvedValue(true);

      await expect(
        service.create({
          jobProfileId: JOB_PROFILE_ID,
          name: 'Weekend availability',
        }),
      ).rejects.toThrow(ConflictException);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('updates the group', async () => {
      const group = createGroup();
      repository.findOneById.mockResolvedValue(group);

      await service.update(GROUP_ID, { name: 'Availability' });

      expect(repository.update).toHaveBeenCalledWith(group, {
        name: 'Availability',
      });
    });

    it('checks the new name against the other groups of the profile', async () => {
      repository.findOneById.mockResolvedValue(createGroup());

      await service.update(GROUP_ID, { name: 'Availability' });

      expect(repository.existsByName).toHaveBeenCalledWith(
        { jobProfileId: JOB_PROFILE_ID, name: 'Availability' },
        GROUP_ID,
      );
    });

    it('throws when the group does not exist', async () => {
      repository.findOneById.mockResolvedValue(null);

      await expect(
        service.update(GROUP_ID, { name: 'Availability' }),
      ).rejects.toThrow(NotFoundException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('restore', () => {
    it('restores a deleted group', async () => {
      repository.findOneById.mockResolvedValue(createGroup());

      await service.restore(GROUP_ID);

      expect(repository.findOneById).toHaveBeenCalledWith(GROUP_ID, true);
      expect(repository.restore).toHaveBeenCalledWith(GROUP_ID);
    });

    it('rejects when another group of the profile now has its name', async () => {
      repository.findOneById.mockResolvedValue(createGroup());
      repository.existsByName.mockResolvedValue(true);

      await expect(service.restore(GROUP_ID)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.restore).not.toHaveBeenCalled();
    });
  });
});
