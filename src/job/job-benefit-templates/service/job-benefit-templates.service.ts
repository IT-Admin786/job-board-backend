import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobBenefitTemplateDto,
  FindJobBenefitTemplateDto,
  UpdateJobBenefitTemplateDto,
} from '@/job/job-benefit-templates/dto';
import { JobBenefitTemplateRepository } from '@/job/job-benefit-templates/repository';
import { JobBenefitTemplateFindOne } from '@/job/job-benefit-templates/types';

@Injectable()
export class JobBenefitTemplatesService {
  constructor(
    private readonly jobBenefitTemplateRepository: JobBenefitTemplateRepository,
  ) {}

  async findAll(dto: FindJobBenefitTemplateDto) {
    const [jobBenefitTemplates, total] =
      await this.jobBenefitTemplateRepository.findAll(dto);

    return { data: jobBenefitTemplates, total };
  }

  async findById(jobBenefitTemplateId: string) {
    const jobBenefitTemplate =
      await this.jobBenefitTemplateRepository.findById(jobBenefitTemplateId);

    if (!jobBenefitTemplate) {
      throw new NotFoundException('Job-benefit-template not found');
    }

    return jobBenefitTemplate;
  }

  async create(dto: CreateJobBenefitTemplateDto) {
    await this.checkExistingJobBenefitTemplate({ name: dto.name });

    const { deactivated, ...rest } = dto;

    return await this.jobBenefitTemplateRepository.create({
      ...rest,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(jobBenefitTemplateId: string, dto: UpdateJobBenefitTemplateDto) {
    const jobBenefitTemplate = await this.findById(jobBenefitTemplateId);

    if (dto.name) {
      await this.checkExistingJobBenefitTemplate(
        { name: dto.name },
        jobBenefitTemplateId,
      );
    }

    const { deactivated, ...rest } = dto;

    return this.jobBenefitTemplateRepository.update(jobBenefitTemplate, {
      ...rest,
      ...(deactivated !== undefined && {
        deactivatedAt: deactivated ? new Date() : null,
      }),
    });
  }

  async activate(jobBenefitTemplateId: string) {
    const jobBenefitTemplate = await this.findById(jobBenefitTemplateId);
    return this.jobBenefitTemplateRepository.activate(jobBenefitTemplate);
  }

  async deactivate(jobBenefitTemplateId: string) {
    const jobBenefitTemplate = await this.findById(jobBenefitTemplateId);
    return this.jobBenefitTemplateRepository.deactivate(jobBenefitTemplate);
  }

  async delete(jobBenefitTemplateId: string) {
    const jobBenefitTemplate = await this.findById(jobBenefitTemplateId);
    return this.jobBenefitTemplateRepository.delete(jobBenefitTemplate);
  }

  async restore(jobBenefitTemplateId: string) {
    const jobBenefitTemplate = await this.jobBenefitTemplateRepository.findById(
      jobBenefitTemplateId,
      true,
    );

    if (!jobBenefitTemplate) {
      throw new NotFoundException('Job-benefit-template not found');
    }

    return this.jobBenefitTemplateRepository.restore(jobBenefitTemplate);
  }

  // ====== Helper functions ======

  async checkExistingJobBenefitTemplate(
    dto: JobBenefitTemplateFindOne,
    ignoreId?: string,
  ) {
    const existingJobBenefitTemplate =
      await this.jobBenefitTemplateRepository.findOne(dto, ignoreId);

    if (existingJobBenefitTemplate !== null) {
      throw new ConflictException(
        `Job-benefit-template with same name already exists`,
      );
    }
  }
}
