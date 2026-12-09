import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { FindJobProfileScreeningQuestionDto } from '@/job/job-profile-screening-questions/dto';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import {
  JobProfileScreeningQuestionCreate,
  JobProfileScreeningQuestionFindOne,
  JobProfileScreeningQuestionUpdate,
} from '@/job/job-profile-screening-questions/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobProfileScreeningQuestionsRepository {
  constructor(
    @InjectRepository(JobProfileScreeningQuestionEntity, 'postgres')
    private readonly repository: Repository<JobProfileScreeningQuestionEntity>,
  ) {}

  async findAll(dto: FindJobProfileScreeningQuestionDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobProfileScreeningQuestion',
    );

    if (dto.jobProfileId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.jobProfileId = :jobProfileId',
        { jobProfileId: dto.jobProfileId },
      );
    }

    if (dto.screeningQuestionId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.deactivatedAt IS NOT NULL',
      );
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.deactivatedAt IS NULL',
      );
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          profile: true,
          screeningQuestion: { options: true },
          idealAnswers: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: JobProfileScreeningQuestionFindOne) {
    const queryBuilder = this.repository.createQueryBuilder(
      'jobProfileScreeningQuestion',
    );

    queryBuilder
      .andWhere('jobProfileScreeningQuestion.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      })
      .andWhere(
        'jobProfileScreeningQuestion.screeningQuestionId = :screeningQuestionId',
        { screeningQuestionId: dto.screeningQuestionId },
      );

    if (dto.ignoreId) {
      queryBuilder.andWhere(
        'jobProfileScreeningQuestion.jobProfileScreeningQuestionId <> :jobProfileScreeningQuestionId',
        { jobProfileScreeningQuestionId: dto.ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findOneById(
    jobProfileScreeningQuestionId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        jobProfileScreeningQuestionId,
      },
      relations: {
        profile: true,
        screeningQuestion: true,
      },
      withDeleted,
    });
  }

  // Active questions of a profile whose screening question is active too,
  // with the options and ideal answers a job copies from them.
  async findActiveByJobProfileId(jobProfileId: string) {
    return this.repository
      .createQueryBuilder('jobProfileScreeningQuestion')
      .innerJoinAndSelect(
        'jobProfileScreeningQuestion.screeningQuestion',
        'screeningQuestion',
      )
      .leftJoinAndSelect('screeningQuestion.options', 'option')
      .leftJoinAndSelect(
        'jobProfileScreeningQuestion.idealAnswers',
        'idealAnswer',
      )
      .where('jobProfileScreeningQuestion.jobProfileId = :jobProfileId', {
        jobProfileId,
      })
      .andWhere('jobProfileScreeningQuestion.deactivatedAt IS NULL')
      .andWhere('screeningQuestion.deactivatedAt IS NULL')
      .orderBy('jobProfileScreeningQuestion.createdAt', 'ASC')
      .addOrderBy('option.createdAt', 'ASC')
      .getMany();
  }

  async create(dto: JobProfileScreeningQuestionCreate) {
    const newJobProfileScreeningQuestion = this.repository.create(dto);
    return this.repository.save(newJobProfileScreeningQuestion);
  }

  // With idealAnswers, the question's ideal answers are replaced by them in
  // the same transaction; without, they are left as they are.
  async update(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
    dto: JobProfileScreeningQuestionUpdate,
    idealAnswers?: string[],
  ) {
    return this.repository.manager.transaction(async (manager) => {
      manager.merge(
        JobProfileScreeningQuestionEntity,
        jobProfileScreeningQuestion,
        dto,
      );
      const saved = await manager.save(jobProfileScreeningQuestion);

      if (idealAnswers) {
        const { jobProfileScreeningQuestionId } = saved;
        const idealAnswerRepository = manager.getRepository(
          JobProfileScreeningQuestionIdealAnswerEntity,
        );

        await idealAnswerRepository.delete({ jobProfileScreeningQuestionId });

        saved.idealAnswers = await idealAnswerRepository.save(
          idealAnswers.map((idealAnswer) =>
            idealAnswerRepository.create({
              jobProfileScreeningQuestionId,
              idealAnswer,
            }),
          ),
        );
      }

      return saved;
    });
  }

  async deactivate(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
  ) {
    jobProfileScreeningQuestion.deactivatedAt =
      jobProfileScreeningQuestion.deactivatedAt ?? new Date();
    return this.repository.save(jobProfileScreeningQuestion);
  }

  async activate(
    jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity,
  ) {
    jobProfileScreeningQuestion.deactivatedAt = null;
    return this.repository.save(jobProfileScreeningQuestion);
  }

  async remove(jobProfileScreeningQuestionId: string) {
    return this.repository.softDelete({ jobProfileScreeningQuestionId });
  }

  async restore(jobProfileScreeningQuestionId: string) {
    return this.repository.restore({ jobProfileScreeningQuestionId });
  }
}
