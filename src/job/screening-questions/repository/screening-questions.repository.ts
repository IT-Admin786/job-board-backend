import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { FindScreeningQuestionDto } from '@/job/screening-questions/dto';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import {
  ScreeningQuestionCreate,
  ScreeningQuestionFindOne,
  ScreeningQuestionUpdate,
} from '@/job/screening-questions/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionRepository {
  constructor(
    @InjectRepository(ScreeningQuestionsEntity, 'postgres')
    private readonly repository: Repository<ScreeningQuestionsEntity>,
  ) {}

  async findAll(dto: FindScreeningQuestionDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('screeningQuestion')
      .leftJoinAndSelect('screeningQuestion.options', 'option');

    if (dto.search) {
      queryBuilder.andWhere('screeningQuestion.label ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.screeningQuestionCategoryId) {
      queryBuilder.andWhere(
        'screeningQuestion.screeningQuestionCategoryId = :screeningQuestionCategoryId',
        { screeningQuestionCategoryId: dto.screeningQuestionCategoryId },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('screeningQuestion.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('screeningQuestion.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: ScreeningQuestionFindOne, ignoreId?: string) {
    const queryBuilder =
      this.repository.createQueryBuilder('screeningQuestion');

    queryBuilder.andWhere('screeningQuestion.questionHash = :questionHash', {
      questionHash: dto.questionHash,
    });

    if (ignoreId) {
      queryBuilder.andWhere(
        'screeningQuestion.screeningQuestionId <> :screeningQuestionId',
        { screeningQuestionId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(screeningQuestionId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        screeningQuestionId,
      },
      withDeleted,
    });
  }

  async findByIds(screeningQuestionIds: string[]) {
    return this.repository.findBy({
      screeningQuestionId: In(screeningQuestionIds),
    });
  }

  async hasOptions(screeningQuestionId: string) {
    return this.repository
      .createQueryBuilder('screeningQuestion')
      .innerJoin('screeningQuestion.options', 'option')
      .where('screeningQuestion.screeningQuestionId = :screeningQuestionId', {
        screeningQuestionId,
      })
      .getExists();
  }

  // Soft-deleted job profile screening questions are left out of the join.
  async isUsedByJobProfiles(screeningQuestionId: string) {
    return this.repository
      .createQueryBuilder('screeningQuestion')
      .innerJoin(
        'screeningQuestion.jobProfileScreeningQuestions',
        'jobProfileScreeningQuestion',
      )
      .where('screeningQuestion.screeningQuestionId = :screeningQuestionId', {
        screeningQuestionId,
      })
      .getExists();
  }

  async create(dto: ScreeningQuestionCreate) {
    const newScreeningQuestion = this.repository.create(dto);
    return this.repository.save(newScreeningQuestion);
  }

  // With removeJobProfileIdealAnswers, the ideal answers of every job profile
  // screening question using this question (soft-deleted ones included) are
  // deleted in the same transaction.
  async update(
    screeningQuestion: ScreeningQuestionsEntity,
    dto: ScreeningQuestionUpdate,
    removeJobProfileIdealAnswers: boolean = false,
  ) {
    return this.repository.manager.transaction(async (manager) => {
      manager.merge(ScreeningQuestionsEntity, screeningQuestion, dto);
      const saved = await manager.save(screeningQuestion);

      if (removeJobProfileIdealAnswers) {
        const linkedQuestions = manager
          .createQueryBuilder(
            JobProfileScreeningQuestionEntity,
            'jobProfileScreeningQuestion',
          )
          .withDeleted()
          .select('jobProfileScreeningQuestion.jobProfileScreeningQuestionId')
          .where(
            'jobProfileScreeningQuestion.screeningQuestionId = :screeningQuestionId',
          );

        await manager
          .createQueryBuilder()
          .delete()
          .from(JobProfileScreeningQuestionIdealAnswerEntity)
          .where(
            `job_profile_screening_question_id IN (${linkedQuestions.getQuery()})`,
          )
          .setParameters({ screeningQuestionId: saved.screeningQuestionId })
          .execute();
      }

      return saved;
    });
  }

  async deactivate(screeningQuestion: ScreeningQuestionsEntity) {
    screeningQuestion.deactivatedAt = new Date();
    return this.repository.save(screeningQuestion);
  }

  async activate(screeningQuestion: ScreeningQuestionsEntity) {
    screeningQuestion.deactivatedAt = null;
    return this.repository.save(screeningQuestion);
  }

  async delete(screeningQuestionId: string) {
    return this.repository.softDelete({
      screeningQuestionId,
    });
  }

  async restore(screeningQuestionId: string) {
    return this.repository.restore({
      screeningQuestionId,
    });
  }
}
