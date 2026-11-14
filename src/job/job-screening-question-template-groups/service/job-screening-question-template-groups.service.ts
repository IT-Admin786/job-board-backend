import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobProfilesService } from '@/job/job-profiles/service';
import {
  CreateJobScreeningQuestionTemplateGroupDto,
  FindJobScreeningQuestionTemplateGroupDto,
  UpdateJobScreeningQuestionTemplateGroupDto,
} from '@/job/job-screening-question-template-groups/dto';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateGroupRepository } from '@/job/job-screening-question-template-groups/repository';
import {
  JobScreeningQuestionTemplateGroupExistsOptions,
  JobScreeningQuestionTemplateGroupFindOne,
  JobScreeningQuestionTemplateGroupWithTemplates,
} from '@/job/job-screening-question-template-groups/types';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateGroupsService {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupRepository: JobScreeningQuestionTemplateGroupRepository,
    private readonly jobProfilesService: JobProfilesService,
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateGroupDto) {
    const [jobScreeningQuestionTemplateGroups, total] =
      await this.jobScreeningQuestionTemplateGroupRepository.findAll(dto);

    return {
      data: jobScreeningQuestionTemplateGroups.map((group) =>
        this.toGroupWithTemplates(group),
      ),
      total,
    };
  }

  async findById(
    jobScreeningQuestionTemplateGroupId: string,
  ): Promise<JobScreeningQuestionTemplateGroupWithTemplates> {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupRepository.findById(
        jobScreeningQuestionTemplateGroupId,
      );

    if (!jobScreeningQuestionTemplateGroup) {
      throw new NotFoundException(
        'Screening question template group not found',
      );
    }

    return this.toGroupWithTemplates(jobScreeningQuestionTemplateGroup);
  }

  async create(dto: CreateJobScreeningQuestionTemplateGroupDto) {
    const { jobScreeningQuestionTemplateIds = [], ...data } = dto;

    await handleForeignKeyNotFound(
      () => this.jobProfilesService.findById(data.jobProfileId),
      'Job profile not found',
    );

    await this.checkExistingJobScreeningQuestionTemplateGroup({
      jobProfileId: data.jobProfileId,
      name: data.name,
    });

    await this.checkTemplates(
      data.jobProfileId,
      jobScreeningQuestionTemplateIds,
    );

    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupRepository.create(
        data,
        jobScreeningQuestionTemplateIds,
      );

    return this.findById(
      jobScreeningQuestionTemplateGroup.jobScreeningQuestionTemplateGroupId,
    );
  }

  async update(
    jobScreeningQuestionTemplateGroupId: string,
    dto: UpdateJobScreeningQuestionTemplateGroupDto,
  ) {
    const { jobScreeningQuestionTemplateIds, ...data } = dto;

    const jobScreeningQuestionTemplateGroup = await this.findOneById(
      jobScreeningQuestionTemplateGroupId,
    );

    if (data.name) {
      await this.checkExistingJobScreeningQuestionTemplateGroup(
        {
          jobProfileId: jobScreeningQuestionTemplateGroup.jobProfileId,
          name: data.name,
        },
        jobScreeningQuestionTemplateGroupId,
      );
    }

    if (jobScreeningQuestionTemplateIds) {
      await this.checkTemplates(
        jobScreeningQuestionTemplateGroup.jobProfileId,
        jobScreeningQuestionTemplateIds,
      );
    }

    await this.jobScreeningQuestionTemplateGroupRepository.update(
      jobScreeningQuestionTemplateGroup,
      data,
      jobScreeningQuestionTemplateIds,
    );

    return this.findById(jobScreeningQuestionTemplateGroupId);
  }

  async delete(jobScreeningQuestionTemplateGroupId: string) {
    await this.checkExists(jobScreeningQuestionTemplateGroupId);

    return this.jobScreeningQuestionTemplateGroupRepository.delete(
      jobScreeningQuestionTemplateGroupId,
    );
  }

  // A group can't come back while another group of the profile has its name.
  async restore(jobScreeningQuestionTemplateGroupId: string) {
    const jobScreeningQuestionTemplateGroup = await this.findOneById(
      jobScreeningQuestionTemplateGroupId,
      true,
    );

    await this.checkExistingJobScreeningQuestionTemplateGroup(
      {
        jobProfileId: jobScreeningQuestionTemplateGroup.jobProfileId,
        name: jobScreeningQuestionTemplateGroup.name,
      },
      jobScreeningQuestionTemplateGroupId,
    );

    return this.jobScreeningQuestionTemplateGroupRepository.restore(
      jobScreeningQuestionTemplateGroupId,
    );
  }

  // ====== Helper functions ======

  async checkExists(
    jobScreeningQuestionTemplateGroupId: string,
    options?: JobScreeningQuestionTemplateGroupExistsOptions,
  ) {
    const isExists =
      await this.jobScreeningQuestionTemplateGroupRepository.exists(
        jobScreeningQuestionTemplateGroupId,
        options,
      );

    if (!isExists) {
      throw new NotFoundException(
        'Screening question template group not found',
      );
    }
  }

  async checkExistingJobScreeningQuestionTemplateGroup(
    dto: JobScreeningQuestionTemplateGroupFindOne,
    ignoreId?: string,
  ) {
    const isExists =
      await this.jobScreeningQuestionTemplateGroupRepository.existsByName(
        dto,
        ignoreId,
      );

    if (isExists) {
      throw new ConflictException(
        'A group with this name already exists for the job profile',
      );
    }
  }

  // Every template must exist and belong to the group's job profile.
  async checkTemplates(
    jobProfileId: string,
    jobScreeningQuestionTemplateIds: string[],
  ) {
    if (jobScreeningQuestionTemplateIds.length === 0) {
      return;
    }

    const templates =
      await this.jobScreeningQuestionTemplatesService.findAllByIds(
        jobScreeningQuestionTemplateIds,
      );

    if (templates.length !== jobScreeningQuestionTemplateIds.length) {
      throw new BadRequestException('Screening question template not found');
    }

    if (templates.some((template) => template.jobProfileId !== jobProfileId)) {
      throw new BadRequestException(
        'Screening question templates must belong to the job profile of the group',
      );
    }
  }

  // The group row without its templates.
  private async findOneById(
    jobScreeningQuestionTemplateGroupId: string,
    withDeleted: boolean = false,
  ) {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupRepository.findOneById(
        jobScreeningQuestionTemplateGroupId,
        withDeleted,
      );

    if (!jobScreeningQuestionTemplateGroup) {
      throw new NotFoundException(
        'Screening question template group not found',
      );
    }

    return jobScreeningQuestionTemplateGroup;
  }

  // Replaces the join rows with the templates they point at, in the order
  // they were added. A link whose template is deleted has no template and is
  // left out.
  private toGroupWithTemplates(
    jobScreeningQuestionTemplateGroup: JobScreeningQuestionTemplateGroupEntity,
  ): JobScreeningQuestionTemplateGroupWithTemplates {
    const { items, ...group } = jobScreeningQuestionTemplateGroup;
    const templates: JobScreeningQuestionTemplateEntity[] = [];
    const sortedItems = [...(items ?? [])].sort(
      (first, second) => first.createdAt.getTime() - second.createdAt.getTime(),
    );

    for (const item of sortedItems) {
      if (item.jobScreeningQuestionTemplate) {
        templates.push(item.jobScreeningQuestionTemplate);
      }
    }

    return { ...group, templates };
  }
}
