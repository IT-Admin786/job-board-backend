import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobScreeningQuestionOptionTemplateDto,
  FindJobScreeningQuestionOptionTemplateDto,
  UpdateJobScreeningQuestionOptionTemplateDto,
} from '@/job/job-screening-question-option-templates/dto';
import { JobScreeningQuestionOptionTemplateRepository } from '@/job/job-screening-question-option-templates/repository';
import { JobScreeningQuestionOptionTemplateFindOne } from '@/job/job-screening-question-option-templates/types';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import { OPTION_INPUT_TYPES } from '@/job/job-screening-question-types/types';

@Injectable()
export class JobScreeningQuestionOptionTemplatesService {
  constructor(
    private readonly jobScreeningQuestionOptionTemplateRepository: JobScreeningQuestionOptionTemplateRepository,
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionOptionTemplateDto) {
    const [jobScreeningQuestionOptionTemplates, total] =
      await this.jobScreeningQuestionOptionTemplateRepository.findAll(dto);

    return { data: jobScreeningQuestionOptionTemplates, total };
  }

  async findById(jobScreeningQuestionOptionTemplateId: string) {
    const jobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplateRepository.findById(
        jobScreeningQuestionOptionTemplateId,
      );

    if (!jobScreeningQuestionOptionTemplate) {
      throw new NotFoundException(
        'Screening question option template not found',
      );
    }

    return jobScreeningQuestionOptionTemplate;
  }

  async create(dto: CreateJobScreeningQuestionOptionTemplateDto) {
    await this.checkQuestionTemplate(dto.jobScreeningQuestionTemplateId);
    await this.checkExistingJobScreeningQuestionOptionTemplate({
      jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId,
      value: dto.value,
    });

    return this.jobScreeningQuestionOptionTemplateRepository.create(dto);
  }

  async update(
    jobScreeningQuestionOptionTemplateId: string,
    dto: UpdateJobScreeningQuestionOptionTemplateDto,
  ) {
    const jobScreeningQuestionOptionTemplate = await this.findById(
      jobScreeningQuestionOptionTemplateId,
    );

    if (dto.value) {
      await this.checkExistingJobScreeningQuestionOptionTemplate(
        {
          jobScreeningQuestionTemplateId:
            jobScreeningQuestionOptionTemplate.jobScreeningQuestionTemplateId,
          value: dto.value,
        },
        jobScreeningQuestionOptionTemplateId,
      );
    }

    return this.jobScreeningQuestionOptionTemplateRepository.update(
      jobScreeningQuestionOptionTemplate,
      dto,
    );
  }

  async delete(jobScreeningQuestionOptionTemplateId: string) {
    await this.findById(jobScreeningQuestionOptionTemplateId);
    return this.jobScreeningQuestionOptionTemplateRepository.delete(
      jobScreeningQuestionOptionTemplateId,
    );
  }

  async restore(jobScreeningQuestionOptionTemplateId: string) {
    const jobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplateRepository.findById(
        jobScreeningQuestionOptionTemplateId,
        true,
      );

    if (!jobScreeningQuestionOptionTemplate) {
      throw new NotFoundException(
        'Screening question option template not found',
      );
    }

    // The question template may have been deleted or changed to a type
    // without options since this option was deleted.
    await this.checkQuestionTemplate(
      jobScreeningQuestionOptionTemplate.jobScreeningQuestionTemplateId,
    );

    // The unique index only covers rows that are not deleted, so the same
    // value may have been added again since this one was deleted.
    await this.checkExistingJobScreeningQuestionOptionTemplate(
      {
        jobScreeningQuestionTemplateId:
          jobScreeningQuestionOptionTemplate.jobScreeningQuestionTemplateId,
        value: jobScreeningQuestionOptionTemplate.value,
      },
      jobScreeningQuestionOptionTemplateId,
    );

    return this.jobScreeningQuestionOptionTemplateRepository.restore(
      jobScreeningQuestionOptionTemplateId,
    );
  }

  // ====== Helper functions ======

  // Only radio and checkbox question templates have options.
  async checkQuestionTemplate(jobScreeningQuestionTemplateId: string) {
    const isExists = await this.jobScreeningQuestionTemplatesService.exists(
      jobScreeningQuestionTemplateId,
    );

    if (!isExists) {
      throw new BadRequestException('Screening question template not found');
    }

    const hasOptionInput =
      await this.jobScreeningQuestionTemplatesService.exists(
        jobScreeningQuestionTemplateId,
        { questionInputTypes: OPTION_INPUT_TYPES },
      );

    if (!hasOptionInput) {
      throw new BadRequestException(
        'Options can only be added to question templates with a radio or checkbox input',
      );
    }
  }

  async checkExistingJobScreeningQuestionOptionTemplate(
    dto: JobScreeningQuestionOptionTemplateFindOne,
    ignoreId?: string,
  ) {
    const existingJobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplateRepository.findOne(
        dto,
        ignoreId,
      );

    if (existingJobScreeningQuestionOptionTemplate !== null) {
      throw new ConflictException(
        'An option with this value is already added to the screening question template',
      );
    }
  }
}
