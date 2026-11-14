import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { FindJobScreeningQuestionTemplateDto } from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import {
  JobScreeningQuestionTemplateCreate,
  JobScreeningQuestionTemplateExistsOptions,
  JobScreeningQuestionTemplateFindOne,
  JobScreeningQuestionTemplateUpdate,
} from '@/job/job-screening-question-templates/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionTemplateEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionTemplateEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionTemplate')
      .leftJoinAndSelect('jobScreeningQuestionTemplate.options', 'option')
      .leftJoinAndSelect(
        'jobScreeningQuestionTemplate.idealAnswers',
        'idealAnswer',
      );

    if (dto.jobProfileId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplate.jobProfileId = :jobProfileId',
        { jobProfileId: dto.jobProfileId },
      );
    }

    if (dto.jobScreeningQuestionTypeId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplate.jobScreeningQuestionTypeId = :jobScreeningQuestionTypeId',
        { jobScreeningQuestionTypeId: dto.jobScreeningQuestionTypeId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplate.question ILIKE :search',
        { search: `%${dto.search}%` },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Existence checks only, so no relations are loaded.
  async exists(
    jobScreeningQuestionTemplateId: string,
    {
      withDeleted = false,
      questionInputTypes,
    }: JobScreeningQuestionTemplateExistsOptions = {},
  ) {
    return this.repository.exists({
      where: {
        jobScreeningQuestionTemplateId,
        ...(questionInputTypes && {
          questionInputType: In(questionInputTypes),
        }),
      },
      withDeleted,
    });
  }

  // Non-deleted templates among the ids, with only their id and job profile.
  async findAllByIds(jobScreeningQuestionTemplateIds: string[]) {
    return this.repository.find({
      select: { jobScreeningQuestionTemplateId: true, jobProfileId: true },
      where: {
        jobScreeningQuestionTemplateId: In(jobScreeningQuestionTemplateIds),
      },
    });
  }

  async existsByQuestion(
    dto: JobScreeningQuestionTemplateFindOne,
    ignoreId?: string,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionTemplate')
      .andWhere('jobScreeningQuestionTemplate.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      })
      .andWhere('jobScreeningQuestionTemplate.question = :question', {
        question: dto.question,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplate.jobScreeningQuestionTemplateId <> :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: ignoreId },
      );
    }

    return queryBuilder.getExists();
  }

  async findById(
    jobScreeningQuestionTemplateId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningQuestionTemplateId },
      relations: {
        jobScreeningQuestionType: true,
        options: true,
        idealAnswers: true,
      },
      withDeleted,
    });
  }

  async create(data: JobScreeningQuestionTemplateCreate) {
    const newJobScreeningQuestionTemplate = this.repository.create(data);
    return this.repository.save(newJobScreeningQuestionTemplate);
  }

  async update(
    jobScreeningQuestionTemplate: JobScreeningQuestionTemplateEntity,
    dto: JobScreeningQuestionTemplateUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionTemplate, dto);
    return this.repository.save(jobScreeningQuestionTemplate);
  }

  async delete(jobScreeningQuestionTemplateId: string) {
    return this.repository.softDelete({ jobScreeningQuestionTemplateId });
  }

  async restore(jobScreeningQuestionTemplateId: string) {
    return this.repository.restore({ jobScreeningQuestionTemplateId });
  }
}
