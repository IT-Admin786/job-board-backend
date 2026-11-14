import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { JobProfilesService } from '@/job/job-profiles/service';
import {
  CreateJobScreeningQuestionTemplateDto,
  FindJobScreeningQuestionTemplateDto,
  UpdateJobScreeningQuestionTemplateDto,
} from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplateRepository } from '@/job/job-screening-question-templates/repository';
import {
  JobScreeningQuestionTemplateExistsOptions,
  JobScreeningQuestionTemplateFindOne,
} from '@/job/job-screening-question-templates/types';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplatesService {
  constructor(
    private readonly jobScreeningQuestionTemplateRepository: JobScreeningQuestionTemplateRepository,
    private readonly jobProfilesService: JobProfilesService,
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateDto) {
    const [jobScreeningQuestionTemplates, total] =
      await this.jobScreeningQuestionTemplateRepository.findAll(dto);

    return { data: jobScreeningQuestionTemplates, total };
  }

  async findById(jobScreeningQuestionTemplateId: string) {
    const jobScreeningQuestionTemplate =
      await this.jobScreeningQuestionTemplateRepository.findById(
        jobScreeningQuestionTemplateId,
      );

    if (!jobScreeningQuestionTemplate) {
      throw new NotFoundException('Screening question template not found');
    }

    return jobScreeningQuestionTemplate;
  }

  // For other modules that only need to know the template is there.
  async exists(
    jobScreeningQuestionTemplateId: string,
    options?: JobScreeningQuestionTemplateExistsOptions,
  ) {
    return this.jobScreeningQuestionTemplateRepository.exists(
      jobScreeningQuestionTemplateId,
      options,
    );
  }

  // For other modules that check templates by id; deleted ones are left out.
  async findAllByIds(jobScreeningQuestionTemplateIds: string[]) {
    return this.jobScreeningQuestionTemplateRepository.findAllByIds(
      jobScreeningQuestionTemplateIds,
    );
  }

  async create(dto: CreateJobScreeningQuestionTemplateDto) {
    await handleForeignKeyNotFound(
      () => this.jobProfilesService.findById(dto.jobProfileId),
      'Job profile not found',
    );

    if (dto.jobScreeningQuestionTypeId) {
      await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    await this.checkExistingJobScreeningQuestionTemplate({
      jobProfileId: dto.jobProfileId,
      question: dto.question,
    });

    return this.jobScreeningQuestionTemplateRepository.create(dto);
  }

  async update(
    jobScreeningQuestionTemplateId: string,
    dto: UpdateJobScreeningQuestionTemplateDto,
  ) {
    const jobScreeningQuestionTemplate = await this.findById(
      jobScreeningQuestionTemplateId,
    );

    if (
      dto.jobScreeningQuestionTypeId &&
      dto.jobScreeningQuestionTypeId !==
        jobScreeningQuestionTemplate.jobScreeningQuestionTypeId
    ) {
      // findById loads the type relation, and on save TypeORM takes the
      // foreign key from the relation, so it is swapped for the new type.
      jobScreeningQuestionTemplate.jobScreeningQuestionType =
        await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    if (dto.question) {
      await this.checkExistingJobScreeningQuestionTemplate(
        {
          jobProfileId: jobScreeningQuestionTemplate.jobProfileId,
          question: dto.question,
        },
        jobScreeningQuestionTemplateId,
      );
    }

    return this.jobScreeningQuestionTemplateRepository.update(
      jobScreeningQuestionTemplate,
      dto,
    );
  }

  async delete(jobScreeningQuestionTemplateId: string) {
    await this.checkExists(jobScreeningQuestionTemplateId);
    return this.jobScreeningQuestionTemplateRepository.delete(
      jobScreeningQuestionTemplateId,
    );
  }

  async restore(jobScreeningQuestionTemplateId: string) {
    await this.checkExists(jobScreeningQuestionTemplateId, {
      withDeleted: true,
    });

    return this.jobScreeningQuestionTemplateRepository.restore(
      jobScreeningQuestionTemplateId,
    );
  }

  // ====== Helper functions ======

  async checkExists(
    jobScreeningQuestionTemplateId: string,
    options?: JobScreeningQuestionTemplateExistsOptions,
  ) {
    const isExists = await this.exists(jobScreeningQuestionTemplateId, options);

    if (!isExists) {
      throw new NotFoundException('Screening question template not found');
    }
  }

  // Templates can't point at an inactive question type.
  async checkQuestionType(
    jobScreeningQuestionTypeId: string,
  ): Promise<JobScreeningQuestionTypeEntity> {
    const jobScreeningQuestionType = await handleForeignKeyNotFound(
      () =>
        this.jobScreeningQuestionTypesService.findById(
          jobScreeningQuestionTypeId,
        ),
      'Screening question type not found',
    );

    if (jobScreeningQuestionType.deactivatedAt) {
      throw new BadRequestException('Screening question type is inactive');
    }

    return jobScreeningQuestionType;
  }

  async checkExistingJobScreeningQuestionTemplate(
    dto: JobScreeningQuestionTemplateFindOne,
    ignoreId?: string,
  ) {
    const isExists =
      await this.jobScreeningQuestionTemplateRepository.existsByQuestion(
        dto,
        ignoreId,
      );

    if (isExists) {
      throw new ConflictException(
        'This question is already added to the job profile',
      );
    }
  }
}
