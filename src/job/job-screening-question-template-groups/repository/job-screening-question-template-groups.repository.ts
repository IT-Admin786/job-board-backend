import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { FindJobScreeningQuestionTemplateGroupDto } from '@/job/job-screening-question-template-groups/dto';
import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import {
  JobScreeningQuestionTemplateGroupCreate,
  JobScreeningQuestionTemplateGroupExistsOptions,
  JobScreeningQuestionTemplateGroupFindOne,
  JobScreeningQuestionTemplateGroupUpdate,
} from '@/job/job-screening-question-template-groups/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobScreeningQuestionTemplateGroupRepository {
  constructor(
    @InjectRepository(JobScreeningQuestionTemplateGroupEntity, 'postgres')
    private readonly repository: Repository<JobScreeningQuestionTemplateGroupEntity>,
  ) {}

  async findAll(dto: FindJobScreeningQuestionTemplateGroupDto) {
    const queryBuilder = this.withTemplates();

    if (dto.jobProfileId) {
      queryBuilder.andWhere('templateGroup.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      });
    }

    if (dto.jobScreeningQuestionTemplateId) {
      queryBuilder.andWhere(
        (subQuery) =>
          `templateGroup.jobScreeningQuestionTemplateGroupId IN ${subQuery
            .subQuery()
            .select('filterItem.jobScreeningQuestionTemplateGroupId')
            .from(JobScreeningQuestionTemplateGroupItemEntity, 'filterItem')
            .where(
              'filterItem.jobScreeningQuestionTemplateId = :jobScreeningQuestionTemplateId',
            )
            .getQuery()}`,
        { jobScreeningQuestionTemplateId: dto.jobScreeningQuestionTemplateId },
      );
    }

    if (dto.search) {
      queryBuilder.andWhere('templateGroup.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findById(jobScreeningQuestionTemplateGroupId: string) {
    return this.withTemplates()
      .where(
        'templateGroup.jobScreeningQuestionTemplateGroupId = :jobScreeningQuestionTemplateGroupId',
        { jobScreeningQuestionTemplateGroupId },
      )
      .getOne();
  }

  // Existence checks only, so no relations are loaded.
  async exists(
    jobScreeningQuestionTemplateGroupId: string,
    {
      withDeleted = false,
    }: JobScreeningQuestionTemplateGroupExistsOptions = {},
  ) {
    return this.repository.exists({
      where: { jobScreeningQuestionTemplateGroupId },
      withDeleted,
    });
  }

  // The group row only, for update and restore.
  async findOneById(
    jobScreeningQuestionTemplateGroupId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: { jobScreeningQuestionTemplateGroupId },
      withDeleted,
    });
  }

  async existsByName(
    dto: JobScreeningQuestionTemplateGroupFindOne,
    ignoreId?: string,
  ) {
    return this.repository.exists({
      where: {
        jobProfileId: dto.jobProfileId,
        name: dto.name,
        ...(ignoreId && {
          jobScreeningQuestionTemplateGroupId: Not(ignoreId),
        }),
      },
    });
  }

  async create(data: JobScreeningQuestionTemplateGroupCreate) {
    const newJobScreeningQuestionTemplateGroup = this.repository.create(data);
    return this.repository.save(newJobScreeningQuestionTemplateGroup);
  }

  async update(
    jobScreeningQuestionTemplateGroup: JobScreeningQuestionTemplateGroupEntity,
    dto: JobScreeningQuestionTemplateGroupUpdate,
  ) {
    this.repository.merge(jobScreeningQuestionTemplateGroup, dto);
    return this.repository.save(jobScreeningQuestionTemplateGroup);
  }

  async delete(jobScreeningQuestionTemplateGroupId: string) {
    return this.repository.softDelete({ jobScreeningQuestionTemplateGroupId });
  }

  async restore(jobScreeningQuestionTemplateGroupId: string) {
    return this.repository.restore({ jobScreeningQuestionTemplateGroupId });
  }

  // ====== Helper functions ======

  // A group with its non-deleted links (items), each with its template and
  // the template's non-deleted options and ideal answers. A link to a deleted
  // template is left out, so item.jobScreeningQuestionTemplate is never null.
  // Templates inside a group follow their score, highest first.
  private withTemplates() {
    return this.repository
      .createQueryBuilder('templateGroup')
      .leftJoinAndSelect(
        'templateGroup.items',
        'item',
        `item.deletedAt IS NULL AND EXISTS (
          SELECT 1 FROM job.job_screening_question_templates linkedTemplate
          WHERE linkedTemplate.job_screening_question_template_id = item.job_screening_question_template_id
            AND linkedTemplate.deleted_at IS NULL
        )`,
      )
      .leftJoinAndSelect(
        'item.jobScreeningQuestionTemplate',
        'template',
        'template.deletedAt IS NULL',
      )
      .leftJoinAndSelect(
        'template.options',
        'option',
        'option.deletedAt IS NULL',
      )
      .leftJoinAndSelect(
        'template.idealAnswers',
        'idealAnswer',
        'idealAnswer.deletedAt IS NULL',
      )
      .orderBy('templateGroup.name', 'ASC')
      .addOrderBy('template.score', 'DESC');
  }
}
