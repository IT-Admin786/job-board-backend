import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningQuestionOptionTemplateDto } from '@/job/job-screening-question-option-templates/dto';
import { JobScreeningQuestionOptionTemplateEntity } from '@/job/job-screening-question-option-templates/entity';
import {
  JobScreeningQuestionOptionTemplateCreate,
  JobScreeningQuestionOptionTemplateFindOne,
  JobScreeningQuestionOptionTemplateUpdate,
} from '@/job/job-screening-question-option-templates/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionOptionTemplateRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionOptionTemplateEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionOptionTemplateEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionOptionTemplateDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionOptionTemplate',
    );

    if (dto.jobScreeningQuestionTemplateId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionOptionTemplate.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere(
        '(jobScreeningQuestionOptionTemplate.label ILIKE :search OR jobScreeningQuestionOptionTemplate.value ILIKE :search)',
        { search: `%${dto.search}%` },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(
    dto: JobScreeningQuestionOptionTemplateFindOne,
    ignoreId?: string,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionOptionTemplate')
      .andWhere(
        'jobScreeningQuestionOptionTemplate.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      )
      .andWhere('jobScreeningQuestionOptionTemplate.value = :value', {
        value: dto.value,
      });

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionOptionTemplate.jobScreeningQuestionOptionTemplateId <> :jobScreeningQuestionOptionTemplateId',
        { jobScreeningQuestionOptionTemplateId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionOptionTemplateId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningQuestionOptionTemplateId },
      withDeleted,
    });
  }

  async create(data: JobScreeningQuestionOptionTemplateCreate) {
    const newJobScreeningQuestionOptionTemplate = this.repository.create(data);
    return this.repository.save(newJobScreeningQuestionOptionTemplate);
  }

  async update(
    jobScreeningQuestionOptionTemplate: JobScreeningQuestionOptionTemplateEntity,
    dto: JobScreeningQuestionOptionTemplateUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionOptionTemplate, dto);
    return this.repository.save(jobScreeningQuestionOptionTemplate);
  }

  async delete(jobScreeningQuestionOptionTemplateId: string) {
    return this.repository.softDelete({ jobScreeningQuestionOptionTemplateId });
  }

  async restore(jobScreeningQuestionOptionTemplateId: string) {
    return this.repository.restore({ jobScreeningQuestionOptionTemplateId });
  }
}
