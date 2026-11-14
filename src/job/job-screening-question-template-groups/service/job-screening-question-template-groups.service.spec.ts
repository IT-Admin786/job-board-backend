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
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import { JobScreeningQuestionTemplateGroupsService } from './job-screening-question-template-groups.service';

const JOB_PROFILE_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const OTHER_JOB_PROFILE_ID = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const GROUP_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const TEMPLATE_ID_1 = 'b7e2c1d4-5f6a-4b3c-8d9e-0a1b2c3d4e5f';
const TEMPLATE_ID_2 = 'c8f3d2e5-6a7b-4c4d-9e0f-1b2c3d4e5f6a';

describe('JobScreeningQuestionTemplateGroupsService', () => {
  let service: JobScreeningQuestionTemplateGroupsService;
  let repository: DeepMocked<JobScreeningQuestionTemplateGroupRepository>;
  let jobProfilesService: DeepMocked<JobProfilesService>;
  let templatesService: DeepMocked<JobScreeningQuestionTemplatesService>;

  const template1: JobScreeningQuestionTemplateEntity = {
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_1,
    jobProfileId: JOB_PROFILE_ID,
    question: 'Can you work weekends?',
  };

  const template2: JobScreeningQuestionTemplateEntity = {
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_2,
    jobProfileId: JOB_PROFILE_ID,
    question: 'Are you available on Saturdays?',
  };

  const templateOfOtherProfile: JobScreeningQuestionTemplateEntity = {
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_2,
    jobProfileId: OTHER_JOB_PROFILE_ID,
  };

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

  const itemWithTemplate1: JobScreeningQuestionTemplateGroupItemEntity = {
    ...createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_1,
    jobScreeningQuestionTemplate: template1,
    createdAt: new Date('2026-11-01T10:00:00Z'),
  };

  const itemWithTemplate2: JobScreeningQuestionTemplateGroupItemEntity = {
    ...createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_2,
    jobScreeningQuestionTemplate: template2,
    createdAt: new Date('2026-11-02T10:00:00Z'),
  };

  // The join condition leaves the template out when it is deleted.
  const itemWithDeletedTemplate = {
    ...createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID_2,
    jobScreeningQuestionTemplate: null,
    createdAt: new Date('2026-11-03T10:00:00Z'),
  } as unknown as JobScreeningQuestionTemplateGroupItemEntity;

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
        {
          provide: JobScreeningQuestionTemplatesService,
          useValue: createMock<JobScreeningQuestionTemplatesService>(),
        },
      ],
    }).compile();

    service = module.get(JobScreeningQuestionTemplateGroupsService);
    repository = module.get(JobScreeningQuestionTemplateGroupRepository);
    jobProfilesService = module.get(JobProfilesService);
    templatesService = module.get(JobScreeningQuestionTemplatesService);

    jobProfilesService.findById.mockResolvedValue(
      createMock<JobProfileEntity>(),
    );
    repository.existsByName.mockResolvedValue(false);
  });

  describe('findById', () => {
    it('returns the templates of the group instead of the join rows', async () => {
      repository.findById.mockResolvedValue(
        createGroup({ items: [itemWithTemplate1, itemWithDeletedTemplate] }),
      );

      const group = await service.findById(GROUP_ID);

      expect(group.templates).toEqual([template1]);
      expect(group).not.toHaveProperty('items');
    });

    it('returns the templates in the order they were added', async () => {
      repository.findById.mockResolvedValue(
        createGroup({ items: [itemWithTemplate2, itemWithTemplate1] }),
      );

      const group = await service.findById(GROUP_ID);

      expect(group.templates).toEqual([template1, template2]);
    });

    it('throws when the group does not exist', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById(GROUP_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates the group with its templates', async () => {
      templatesService.findAllByIds.mockResolvedValue([template1, template2]);
      repository.create.mockResolvedValue(createGroup());
      repository.findById.mockResolvedValue(createGroup());

      await service.create({
        jobProfileId: JOB_PROFILE_ID,
        name: 'Weekend availability',
        jobScreeningQuestionTemplateIds: [TEMPLATE_ID_1, TEMPLATE_ID_2],
      });

      expect(repository.create).toHaveBeenCalledWith(
        { jobProfileId: JOB_PROFILE_ID, name: 'Weekend availability' },
        [TEMPLATE_ID_1, TEMPLATE_ID_2],
      );
    });

    it('creates an empty group without looking up templates', async () => {
      repository.create.mockResolvedValue(createGroup());
      repository.findById.mockResolvedValue(createGroup());

      await service.create({
        jobProfileId: JOB_PROFILE_ID,
        name: 'Weekend availability',
      });

      expect(templatesService.findAllByIds).not.toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        { jobProfileId: JOB_PROFILE_ID, name: 'Weekend availability' },
        [],
      );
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

    it('rejects a template that does not exist', async () => {
      templatesService.findAllByIds.mockResolvedValue([template1]);

      await expect(
        service.create({
          jobProfileId: JOB_PROFILE_ID,
          name: 'Weekend availability',
          jobScreeningQuestionTemplateIds: [TEMPLATE_ID_1, TEMPLATE_ID_2],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a template of another job profile', async () => {
      templatesService.findAllByIds.mockResolvedValue([
        template1,
        templateOfOtherProfile,
      ]);

      await expect(
        service.create({
          jobProfileId: JOB_PROFILE_ID,
          name: 'Weekend availability',
          jobScreeningQuestionTemplateIds: [TEMPLATE_ID_1, TEMPLATE_ID_2],
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('replaces the templates when template ids are sent', async () => {
      const group = createGroup();
      repository.findOneById.mockResolvedValue(group);
      repository.findById.mockResolvedValue(group);
      templatesService.findAllByIds.mockResolvedValue([template2]);

      await service.update(GROUP_ID, {
        jobScreeningQuestionTemplateIds: [TEMPLATE_ID_2],
      });

      expect(repository.update).toHaveBeenCalledWith(group, {}, [
        TEMPLATE_ID_2,
      ]);
    });

    it('keeps the templates when template ids are left out', async () => {
      const group = createGroup();
      repository.findOneById.mockResolvedValue(group);
      repository.findById.mockResolvedValue(group);

      await service.update(GROUP_ID, { name: 'Availability' });

      expect(templatesService.findAllByIds).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith(
        group,
        { name: 'Availability' },
        undefined,
      );
    });

    it('checks the new name against the other groups of the profile', async () => {
      const group = createGroup();
      repository.findOneById.mockResolvedValue(group);
      repository.findById.mockResolvedValue(group);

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
