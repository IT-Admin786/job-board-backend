import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobProfileTemplateDto } from '@/job/job-profile-templates/dto';
import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import {
  JobProfileTemplateCreate,
  JobProfileTemplateFindOne,
  JobProfileTemplateUpdate,
} from '@/job/job-profile-templates/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobProfileTemplateRepository {
  constructor(
    @InjectRepository(JobProfileTemplateEntity, 'postgres')
    private readonly repository: Repository<JobProfileTemplateEntity>,
  ) {}

  async findAll(dto: FindJobProfileTemplateDto) {
    const queryBuilder =
      this.repository.createQueryBuilder('jobProfileTemplate');

    if (dto.search) {
      queryBuilder.andWhere('jobProfileTemplate.content ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.jobProfileId) {
      queryBuilder.andWhere('jobProfileTemplate.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      });
    }

    if (dto.type) {
      queryBuilder.andWhere('jobProfileTemplate.type = :type', {
        type: dto.type,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('jobProfileTemplate.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('jobProfileTemplate.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          profile: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: JobProfileTemplateFindOne) {
    const queryBuilder =
      this.repository.createQueryBuilder('jobProfileTemplate');

    queryBuilder
      .andWhere('jobProfileTemplate.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      })
      .andWhere('jobProfileTemplate.type = :type', { type: dto.type })
      .andWhere('jobProfileTemplate.name = :name', { name: dto.name });

    if (dto.ignoreId) {
      queryBuilder.andWhere(
        'jobProfileTemplate.jobProfileTemplateId <> :jobProfileTemplateId',
        { jobProfileTemplateId: dto.ignoreId },
      );
    }

    return queryBuilder
      .setFindOptions({
        relations: { profile: true },
      })
      .getOne();
  }

  async findById(jobProfileTemplateId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobProfileTemplateId,
      },
      relations: {
        profile: true,
      },
      withDeleted,
    });
  }

  async create(dto: JobProfileTemplateCreate) {
    const newJobProfileTemplate = this.repository.create(dto);
    return this.repository.save(newJobProfileTemplate);
  }

  async update(
    jobProfileTemplate: JobProfileTemplateEntity,
    dto: JobProfileTemplateUpdate,
  ) {
    this.repository.merge(jobProfileTemplate, dto);
    return this.repository.save(jobProfileTemplate);
  }

  async deactivate(jobProfileTemplate: JobProfileTemplateEntity) {
    jobProfileTemplate.deactivatedAt = new Date();
    return this.repository.save(jobProfileTemplate);
  }

  async activate(jobProfileTemplate: JobProfileTemplateEntity) {
    jobProfileTemplate.deactivatedAt = null;
    return this.repository.save(jobProfileTemplate);
  }

  async delete(jobProfileTemplateId: string) {
    return this.repository.softDelete({ jobProfileTemplateId });
  }

  async restore(jobProfileTemplateId: string) {
    return this.repository.restore({ jobProfileTemplateId });
  }
}
