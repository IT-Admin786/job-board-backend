import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobScreeningQuestionTemplateGroupItemDto } from '@/job/job-screening-question-template-group-items/dto';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import {
  JobScreeningQuestionTemplateGroupItemCreate,
  JobScreeningQuestionTemplateGroupItemFindOne,
  JobScreeningQuestionTemplateGroupItemUpdate,
} from '@/job/job-screening-question-template-group-items/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateGroupItemRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionTemplateGroupItemEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionTemplateGroupItemEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateGroupItemDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobScreeningQuestionTemplateGroupItem',
    );

    if (dto.jobScreeningQuestionTemplateGroupId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateGroupId = :jobScreeningQuestionTemplateGroupId',
        {
          jobScreeningQuestionTemplateGroupId:
            dto.jobScreeningQuestionTemplateGroupId,
        },
      );
    }

    if (dto.jobScreeningQuestionTemplateId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(
    dto: JobScreeningQuestionTemplateGroupItemFindOne,
    ignoreId?: string,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobScreeningQuestionTemplateGroupItem')
      .andWhere(
        'jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateGroupId = :jobScreeningQuestionTemplateGroupId',
        {
          jobScreeningQuestionTemplateGroupId:
            dto.jobScreeningQuestionTemplateGroupId,
        },
      )
      .andWhere(
        'jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      );

    if (ignoreId) {
      queryBuilder.andWhere(
        'jobScreeningQuestionTemplateGroupItem.jobScreeningQuestionTemplateGroupItemId <> :jobScreeningQuestionTemplateGroupItemId',
        { jobScreeningQuestionTemplateGroupItemId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    jobScreeningQuestionTemplateGroupItemId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningQuestionTemplateGroupItemId },
      withDeleted,
    });
  }

  async create(data: JobScreeningQuestionTemplateGroupItemCreate) {
    const newJobScreeningQuestionTemplateGroupItem =
      this.repository.create(data);
    return this.repository.save(newJobScreeningQuestionTemplateGroupItem);
  }

  async update(
    jobScreeningQuestionTemplateGroupItem: JobScreeningQuestionTemplateGroupItemEntity,
    dto: JobScreeningQuestionTemplateGroupItemUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionTemplateGroupItem, dto);
    return this.repository.save(jobScreeningQuestionTemplateGroupItem);
  }

  async delete(jobScreeningQuestionTemplateGroupItemId: string) {
    return this.repository.softDelete({
      jobScreeningQuestionTemplateGroupItemId,
    });
  }

  async restore(jobScreeningQuestionTemplateGroupItemId: string) {
    return this.repository.restore({ jobScreeningQuestionTemplateGroupItemId });
  }
}
