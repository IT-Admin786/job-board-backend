import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobProfileTemplateDto,
  FindJobProfileTemplateDto,
  UpdateJobProfileTemplateDto,
} from '@/job/job-profile-templates/dto';
import { JobProfileTemplateRepository } from '@/job/job-profile-templates/repository';
import { JobProfileTemplateFindOne } from '@/job/job-profile-templates/types';
import { JobProfilesService } from '@/job/job-profiles/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobProfileTemplatesService {
  constructor(
    private readonly jobProfileTemplateRepository: JobProfileTemplateRepository,
    private readonly jobProfilesService: JobProfilesService,
  ) {}

  async findAll(dto: FindJobProfileTemplateDto) {
    const [jobProfileTemplates, total] =
      await this.jobProfileTemplateRepository.findAll(dto);

    return { data: jobProfileTemplates, total };
  }

  async findById(jobProfileTemplateId: string) {
    const jobProfileTemplate =
      await this.jobProfileTemplateRepository.findById(jobProfileTemplateId);

    if (!jobProfileTemplate) {
      throw new NotFoundException('Job-profile-template not found');
    }

    return jobProfileTemplate;
  }

  async create(dto: CreateJobProfileTemplateDto) {
    await handleForeignKeyNotFound(
      async () => await this.jobProfilesService.findById(dto.jobProfileId),
      'Job profile not found',
    );

    await this.checkExistingJobProfileTemplate({
      jobProfileId: dto.jobProfileId,
      type: dto.type,
    });

    return await this.jobProfileTemplateRepository.create({
      ...dto,
      deactivatedAt: dto.deactivated ? new Date() : null,
    });
  }

  async update(jobProfileTemplateId: string, dto: UpdateJobProfileTemplateDto) {
    const jobProfileTemplate = await this.findById(jobProfileTemplateId);

    await handleForeignKeyNotFound(async () => {
      if (dto.jobProfileId) {
        const profile = await this.jobProfilesService.findById(
          dto.jobProfileId,
        );

        if (jobProfileTemplate) jobProfileTemplate.profile = profile;
      }
    }, 'Job profile not found');

    if (dto.jobProfileId || dto.type) {
      await this.checkExistingJobProfileTemplate(
        {
          jobProfileId: dto.jobProfileId ?? jobProfileTemplate.jobProfileId,
          type: dto.type ?? jobProfileTemplate.type,
        },
        jobProfileTemplateId,
      );
    }

    const { deactivated, ...rest } = dto;

    return this.jobProfileTemplateRepository.update(jobProfileTemplate, {
      ...rest,
      ...(deactivated !== undefined && {
        deactivatedAt: deactivated ? new Date() : null,
      }),
    });
  }

  async activate(jobProfileTemplateId: string) {
    const jobProfileTemplate = await this.findById(jobProfileTemplateId);
    return this.jobProfileTemplateRepository.activate(jobProfileTemplate);
  }

  async deactivate(jobProfileTemplateId: string) {
    const jobProfileTemplate = await this.findById(jobProfileTemplateId);
    return this.jobProfileTemplateRepository.deactivate(jobProfileTemplate);
  }

  async delete(jobProfileTemplateId: string) {
    return this.jobProfileTemplateRepository.delete(jobProfileTemplateId);
  }

  async restore(jobProfileTemplateId: string) {
    const jobProfileTemplate = await this.jobProfileTemplateRepository.findById(
      jobProfileTemplateId,
      true,
    );

    if (!jobProfileTemplate) {
      throw new NotFoundException('Job-profile-template not found');
    }

    return this.jobProfileTemplateRepository.restore(jobProfileTemplateId);
  }

  // ====== Helper functions ======

  async checkExistingJobProfileTemplate(
    dto: JobProfileTemplateFindOne,
    ignoreId?: string,
  ) {
    const existingJobProfileTemplate =
      await this.jobProfileTemplateRepository.findOne(dto, ignoreId);

    if (existingJobProfileTemplate !== null) {
      throw new ConflictException(
        `A template for this job profile and type already exists`,
      );
    }
  }
}
