import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningQuestionTemplateDto } from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import {
  JobScreeningQuestionTemplateCreate,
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
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionTemplate',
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

  async findOne(dto: JobScreeningQuestionTemplateFindOne, ignoreId?: string) {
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

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionTemplateId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningQuestionTemplateId },
      relations: { jobScreeningQuestionType: true },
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
