import { createMock, DeepMocked } from '@golevelup/ts-jest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { JobScreeningQuestionTemplateGroupItemRepository } from '@/job/job-screening-question-template-group-items/repository';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateGroupsService } from '@/job/job-screening-question-template-groups/service';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import { JobScreeningQuestionTemplateGroupItemsService } from './job-screening-question-template-group-items.service';

const JOB_PROFILE_ID = '2c115733-0117-4a56-a9ad-79854f41e8b5';
const OTHER_JOB_PROFILE_ID = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
const GROUP_ID = '7a1d2f9e-3c4b-4e5f-8a6b-1c2d3e4f5a6b';
const TEMPLATE_ID = 'b7e2c1d4-5f6a-4b3c-8d9e-0a1b2c3d4e5f';
const OTHER_TEMPLATE_ID = 'c8f3d2e5-6a7b-4c4d-9e0f-1b2c3d4e5f6a';
const ITEM_ID = 'd9a4e3f6-7b8c-4d5e-8f1a-2c3d4e5f6a7b';

describe('JobScreeningQuestionTemplateGroupItemsService', () => {
  let service: JobScreeningQuestionTemplateGroupItemsService;
  let repository: DeepMocked<JobScreeningQuestionTemplateGroupItemRepository>;
  let groupsService: DeepMocked<JobScreeningQuestionTemplateGroupsService>;
  let templatesService: DeepMocked<JobScreeningQuestionTemplatesService>;

  const group: JobScreeningQuestionTemplateGroupEntity = {
    ...createMock<JobScreeningQuestionTemplateGroupEntity>(),
    jobScreeningQuestionTemplateGroupId: GROUP_ID,
    jobProfileId: JOB_PROFILE_ID,
  };

  const template: JobScreeningQuestionTemplateEntity = {
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    jobScreeningQuestionTemplateId: TEMPLATE_ID,
    jobProfileId: JOB_PROFILE_ID,
  };

  const templateOfOtherProfile: JobScreeningQuestionTemplateEntity = {
    ...createMock<JobScreeningQuestionTemplateEntity>(),
    jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
    jobProfileId: OTHER_JOB_PROFILE_ID,
  };

  const item: JobScreeningQuestionTemplateGroupItemEntity = {
    ...createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
    jobScreeningQuestionTemplateGroupItemId: ITEM_ID,
    jobScreeningQuestionTemplateGroupId: GROUP_ID,
    jobScreeningQuestionTemplateId: TEMPLATE_ID,
  };

  const createDto = {
    jobScreeningQuestionTemplateGroupId: GROUP_ID,
    jobScreeningQuestionTemplateId: TEMPLATE_ID,
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        JobScreeningQuestionTemplateGroupItemsService,
        {
          provide: JobScreeningQuestionTemplateGroupItemRepository,
          useValue:
            createMock<JobScreeningQuestionTemplateGroupItemRepository>(),
        },
        {
          provide: JobScreeningQuestionTemplateGroupsService,
          useValue: createMock<JobScreeningQuestionTemplateGroupsService>(),
        },
        {
          provide: JobScreeningQuestionTemplatesService,
          useValue: createMock<JobScreeningQuestionTemplatesService>(),
        },
      ],
    }).compile();

    service = module.get(JobScreeningQuestionTemplateGroupItemsService);
    repository = module.get(JobScreeningQuestionTemplateGroupItemRepository);
    groupsService = module.get(JobScreeningQuestionTemplateGroupsService);
    templatesService = module.get(JobScreeningQuestionTemplatesService);

    groupsService.findOneById.mockResolvedValue(group);
    templatesService.findById.mockResolvedValue(template);
    repository.findOne.mockResolvedValue(null);
  });

  describe('findById', () => {
    it('throws when the item does not exist', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById(ITEM_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('adds the template to the group', async () => {
      repository.create.mockResolvedValue(item);

      const created = await service.create(createDto);

      expect(repository.create).toHaveBeenCalledWith(createDto);
      expect(created).toBe(item);
    });

    it('rejects a group that does not exist', async () => {
      groupsService.findOneById.mockRejectedValue(new NotFoundException());

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a template that does not exist', async () => {
      templatesService.findById.mockRejectedValue(new NotFoundException());

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a template of another job profile', async () => {
      templatesService.findById.mockResolvedValue(templateOfOtherProfile);

      await expect(
        service.create({
          jobScreeningQuestionTemplateGroupId: GROUP_ID,
          jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('rejects a template that is already in the group', async () => {
      repository.findOne.mockResolvedValue(item);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('swaps the template, ignoring the item itself in the duplicate check', async () => {
      repository.findById.mockResolvedValue(item);

      await service.update(ITEM_ID, {
        jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
      });

      expect(repository.findOne).toHaveBeenCalledWith(
        {
          jobScreeningQuestionTemplateGroupId: GROUP_ID,
          jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
        },
        ITEM_ID,
      );
      expect(repository.update).toHaveBeenCalledWith(item, {
        jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
      });
    });

    it('rejects a template of another job profile', async () => {
      repository.findById.mockResolvedValue(item);
      templatesService.findById.mockResolvedValue(templateOfOtherProfile);

      await expect(
        service.update(ITEM_ID, {
          jobScreeningQuestionTemplateId: OTHER_TEMPLATE_ID,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('soft deletes the item', async () => {
      repository.findById.mockResolvedValue(item);

      await service.delete(ITEM_ID);

      expect(repository.delete).toHaveBeenCalledWith(ITEM_ID);
    });
  });

  describe('restore', () => {
    it('restores a deleted item', async () => {
      repository.findById.mockResolvedValue(item);

      await service.restore(ITEM_ID);

      expect(repository.findById).toHaveBeenCalledWith(ITEM_ID, true);
      expect(repository.restore).toHaveBeenCalledWith(ITEM_ID);
    });

    it('rejects when the group was deleted since', async () => {
      repository.findById.mockResolvedValue(item);
      groupsService.findOneById.mockRejectedValue(new NotFoundException());

      await expect(service.restore(ITEM_ID)).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.restore).not.toHaveBeenCalled();
    });

    it('rejects when the template was added to the group again since', async () => {
      repository.findById.mockResolvedValue(item);
      repository.findOne.mockResolvedValue(
        createMock<JobScreeningQuestionTemplateGroupItemEntity>(),
      );

      await expect(service.restore(ITEM_ID)).rejects.toThrow(ConflictException);
      expect(repository.restore).not.toHaveBeenCalled();
    });
  });
});
