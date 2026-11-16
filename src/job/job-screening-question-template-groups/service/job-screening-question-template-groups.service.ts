import {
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
import { JobScreeningQuestionTemplateGroupRepository } from '@/job/job-screening-question-template-groups/repository';
import {
  JobScreeningQuestionTemplateGroupExistsOptions,
  JobScreeningQuestionTemplateGroupFindOne,
} from '@/job/job-screening-question-template-groups/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateGroupsService {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupRepository: JobScreeningQuestionTemplateGroupRepository,
    private readonly jobProfilesService: JobProfilesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateGroupDto) {
    const [jobScreeningQuestionTemplateGroups, total] =
      await this.jobScreeningQuestionTemplateGroupRepository.findAll(dto);

    return { data: jobScreeningQuestionTemplateGroups, total };
  }

  async findById(jobScreeningQuestionTemplateGroupId: string) {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupRepository.findById(
        jobScreeningQuestionTemplateGroupId,
      );

    if (!jobScreeningQuestionTemplateGroup) {
      throw new NotFoundException(
        'Screening question template group not found',
      );
    }

    return jobScreeningQuestionTemplateGroup;
  }

  // Templates are added to the group through the group items endpoints.
  async create(dto: CreateJobScreeningQuestionTemplateGroupDto) {
    await handleForeignKeyNotFound(
      () => this.jobProfilesService.findById(dto.jobProfileId),
      'Job profile not found',
    );

    await this.checkExistingJobScreeningQuestionTemplateGroup({
      jobProfileId: dto.jobProfileId,
      name: dto.name,
    });

    return this.jobScreeningQuestionTemplateGroupRepository.create(dto);
  }

  async update(
    jobScreeningQuestionTemplateGroupId: string,
    dto: UpdateJobScreeningQuestionTemplateGroupDto,
  ) {
    const jobScreeningQuestionTemplateGroup = await this.findOneById(
      jobScreeningQuestionTemplateGroupId,
    );

    if (dto.name) {
      await this.checkExistingJobScreeningQuestionTemplateGroup(
        {
          jobProfileId: jobScreeningQuestionTemplateGroup.jobProfileId,
          name: dto.name,
        },
        jobScreeningQuestionTemplateGroupId,
      );
    }

    return this.jobScreeningQuestionTemplateGroupRepository.update(
      jobScreeningQuestionTemplateGroup,
      dto,
    );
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

  // The group row without its templates. Also used by the group items
  // module to check a group and read its job profile.
  async findOneById(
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
}
