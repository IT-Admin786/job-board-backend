import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningQuestionTemplateGroupItemDto,
  FindJobScreeningQuestionTemplateGroupItemDto,
  UpdateJobScreeningQuestionTemplateGroupItemDto,
} from '@/job/job-screening-question-template-group-items/dto';
import { JobScreeningQuestionTemplateGroupItemRepository } from '@/job/job-screening-question-template-group-items/repository';
import { JobScreeningQuestionTemplateGroupItemFindOne } from '@/job/job-screening-question-template-group-items/types';
import { JobScreeningQuestionTemplateGroupsService } from '@/job/job-screening-question-template-groups/service';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateGroupItemsService {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupItemRepository: JobScreeningQuestionTemplateGroupItemRepository,
    private readonly jobScreeningQuestionTemplateGroupsService: JobScreeningQuestionTemplateGroupsService,
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateGroupItemDto) {
    const [jobScreeningQuestionTemplateGroupItems, total] =
      await this.jobScreeningQuestionTemplateGroupItemRepository.findAll(dto);

    return { data: jobScreeningQuestionTemplateGroupItems, total };
  }

  async findById(jobScreeningQuestionTemplateGroupItemId: string) {
    const jobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemRepository.findById(
        jobScreeningQuestionTemplateGroupItemId,
      );

    if (!jobScreeningQuestionTemplateGroupItem) {
      throw new NotFoundException(
        'Screening question template group item not found',
      );
    }

    return jobScreeningQuestionTemplateGroupItem;
  }

  async create(dto: CreateJobScreeningQuestionTemplateGroupItemDto) {
    await this.checkGroupAndTemplate(dto);
    await this.checkExistingJobScreeningQuestionTemplateGroupItem(dto);

    return this.jobScreeningQuestionTemplateGroupItemRepository.create(dto);
  }

  async update(
    jobScreeningQuestionTemplateGroupItemId: string,
    dto: UpdateJobScreeningQuestionTemplateGroupItemDto,
  ) {
    const jobScreeningQuestionTemplateGroupItem = await this.findById(
      jobScreeningQuestionTemplateGroupItemId,
    );

    if (dto.jobScreeningQuestionTemplateId) {
      const groupItem = {
        jobScreeningQuestionTemplateGroupId:
          jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateGroupId,
        jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId,
      };

      await this.checkGroupAndTemplate(groupItem);
      await this.checkExistingJobScreeningQuestionTemplateGroupItem(
        groupItem,
        jobScreeningQuestionTemplateGroupItemId,
      );
    }

    return this.jobScreeningQuestionTemplateGroupItemRepository.update(
      jobScreeningQuestionTemplateGroupItem,
      dto,
    );
  }

  async delete(jobScreeningQuestionTemplateGroupItemId: string) {
    await this.findById(jobScreeningQuestionTemplateGroupItemId);
    return this.jobScreeningQuestionTemplateGroupItemRepository.delete(
      jobScreeningQuestionTemplateGroupItemId,
    );
  }

  async restore(jobScreeningQuestionTemplateGroupItemId: string) {
    const jobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemRepository.findById(
        jobScreeningQuestionTemplateGroupItemId,
        true,
      );

    if (!jobScreeningQuestionTemplateGroupItem) {
      throw new NotFoundException(
        'Screening question template group item not found',
      );
    }

    // The group or the template may have been deleted since this link was.
    await this.checkGroupAndTemplate(jobScreeningQuestionTemplateGroupItem);

    // The unique index only covers rows that are not deleted, so the same
    // template may have been added to the group again since.
    await this.checkExistingJobScreeningQuestionTemplateGroupItem(
      jobScreeningQuestionTemplateGroupItem,
      jobScreeningQuestionTemplateGroupItemId,
    );

    return this.jobScreeningQuestionTemplateGroupItemRepository.restore(
      jobScreeningQuestionTemplateGroupItemId,
    );
  }

  // ====== Helper functions ======

  // Both must exist, and the template must belong to the group's job profile.
  async checkGroupAndTemplate(
    dto: JobScreeningQuestionTemplateGroupItemFindOne,
  ) {
    const jobScreeningQuestionTemplateGroup = await handleForeignKeyNotFound(
      () =>
        this.jobScreeningQuestionTemplateGroupsService.findOneById(
          dto.jobScreeningQuestionTemplateGroupId,
        ),
      'Screening question template group not found',
    );

    const jobScreeningQuestionTemplate = await handleForeignKeyNotFound(
      () =>
        this.jobScreeningQuestionTemplatesService.findById(
          dto.jobScreeningQuestionTemplateId,
        ),
      'Screening question template not found',
    );

    if (
      jobScreeningQuestionTemplate.jobProfileId !==
      jobScreeningQuestionTemplateGroup.jobProfileId
    ) {
      throw new BadRequestException(
        'The screening question template must belong to the job profile of the group',
      );
    }
  }

  async checkExistingJobScreeningQuestionTemplateGroupItem(
    dto: JobScreeningQuestionTemplateGroupItemFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionTemplateGroupItem =
      await this.jobScreeningQuestionTemplateGroupItemRepository.findOne(
        dto,
        ignoreId,
      );

    if (existingJobScreeningQuestionTemplateGroupItem !== null) {
      throw new ConflictException(
        'This screening question template is already added to the group',
      );
    }
  }
}
