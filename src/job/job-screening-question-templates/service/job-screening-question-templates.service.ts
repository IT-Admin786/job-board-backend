import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

import {
  CreateJobScreeningQuestionTemplateDto,
  FindEmployerJobScreeningQuestionTemplateDto,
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
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { EmployerJobOwner } from '@/job/jobs/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplatesService {
  constructor(
    private readonly jobScreeningQuestionTemplateRepository: JobScreeningQuestionTemplateRepository,
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
    private readonly logger: PinoLogger,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateDto) {
    const [jobScreeningQuestionTemplates, total] =
      await this.jobScreeningQuestionTemplateRepository.findAll(dto);

    return { data: jobScreeningQuestionTemplates, total };
  }

  // Templates already on the job are flagged so they can't be added twice.
  async findAllForEmployer(
    dto: FindEmployerJobScreeningQuestionTemplateDto,
    owner?: EmployerJobOwner,
  ) {
    const { jobId, ...findDto } = dto;
    const { data, total } = await this.findAll(findDto);

    if (jobId && !owner) {
      this.logger.error(
        'Owner is required, to scope jobs to the employer as job id was provided.',
      );
      throw new InternalServerErrorException();
    }

    const addedQuestions = jobId
      ? await this.jobScreeningQuestionsService.findAddedQuestions(
          jobId,
          data.map(({ question }) => question),
          owner,
        )
      : new Set<string>();

    return {
      data: data.map((template) => ({
        ...template,
        isAdded: addedQuestions.has(template.question),
      })),
      total,
    };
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

  async create(dto: CreateJobScreeningQuestionTemplateDto) {
    if (dto.jobScreeningQuestionTypeId) {
      await this.checkQuestionType(dto.jobScreeningQuestionTypeId);
    }

    await this.checkExistingJobScreeningQuestionTemplate({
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
        { question: dto.question },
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
        'A screening question template with this question already exists',
      );
    }
  }
}
