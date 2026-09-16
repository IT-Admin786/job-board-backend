import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobBenefitTemplateDto } from '@/job/job-benefit-templates/dto';
import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import {
  JobBenefitTemplateCreate,
  JobBenefitTemplateFindOne,
  JobBenefitTemplateUpdate,
} from '@/job/job-benefit-templates/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobBenefitTemplateRepository {
  constructor(
    @InjectRepository(JobBenefitTemplateEntity, 'postgres')
    private readonly repository: Repository<JobBenefitTemplateEntity>,
  ) {}

  async findAll(dto: FindJobBenefitTemplateDto) {
    const queryBuilder =
      this.repository.createQueryBuilder('jobBenefitTemplate');

    if (dto.search) {
      queryBuilder.andWhere('jobBenefitTemplate.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('jobBenefitTemplate.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobBenefitTemplate.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: JobBenefitTemplateFindOne, ignoreId?: string) {
    const queryBuilder =
      this.repository.createQueryBuilder('jobBenefitTemplate');

    if (dto.name) {
      queryBuilder.andWhere('jobBenefitTemplate.name ILIKE :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobBenefitTemplate.jobBenefitTemplateId <> :jobBenefitTemplateId',
        { jobBenefitTemplateId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(jobBenefitTemplateId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobBenefitTemplateId,
      },
      withDeleted,
    });
  }

  async create(dto: JobBenefitTemplateCreate) {
    const newJobBenefitTemplate = this.repository.create(dto);
    return this.repository.save(newJobBenefitTemplate);
  }

  async update(
    jobBenefitTemplate: JobBenefitTemplateEntity,
    dto: JobBenefitTemplateUpdate,
  ) {
    this.repository.merge(jobBenefitTemplate, dto);
    return this.repository.save(jobBenefitTemplate);
  }

  async deactivate(jobBenefitTemplate: JobBenefitTemplateEntity) {
    jobBenefitTemplate.deactivatedAt = new Date();
    return this.repository.save(jobBenefitTemplate);
  }

  async activate(jobBenefitTemplate: JobBenefitTemplateEntity) {
    jobBenefitTemplate.deactivatedAt = null;
    return this.repository.save(jobBenefitTemplate);
  }

  async delete(jobBenefitTemplate: JobBenefitTemplateEntity) {
    jobBenefitTemplate.deletedAt = new Date();
    return this.repository.save(jobBenefitTemplate);
  }

  async restore(jobBenefitTemplate: JobBenefitTemplateEntity) {
    jobBenefitTemplate.deletedAt = null;
    return this.repository.save(jobBenefitTemplate);
  }
}
