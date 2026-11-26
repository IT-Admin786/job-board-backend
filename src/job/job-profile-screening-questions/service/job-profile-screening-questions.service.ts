import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobProfileScreeningQuestionDto,
  FindJobProfileScreeningQuestionDto,
  UpdateJobProfileScreeningQuestionDto,
} from '@/job/job-profile-screening-questions/dto';
import { JobProfileScreeningQuestionsRepository } from '@/job/job-profile-screening-questions/repository';
import { JobProfileScreeningQuestionFindOne } from '@/job/job-profile-screening-questions/types';
import { JobProfilesService } from '@/job/job-profiles/service';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobProfileScreeningQuestionsService {
  constructor(
    private readonly jobProfileScreeningQuestionsRepository: JobProfileScreeningQuestionsRepository,
    private readonly jobProfilesService: JobProfilesService,
  ) {}

  async findAll(dto: FindJobProfileScreeningQuestionDto) {
    const [jobProfileScreeningQuestions, total] =
      await this.jobProfileScreeningQuestionsRepository.findAll(dto);

    return { data: jobProfileScreeningQuestions, total };
  }

  async findOneById(jobProfileScreeningQuestionId: string) {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsRepository.findOneById(
        jobProfileScreeningQuestionId,
      );

    if (!jobProfileScreeningQuestion) {
      throw new NotFoundException('Job profile screening question not found');
    }

    return jobProfileScreeningQuestion;
  }

  async create(dto: CreateJobProfileScreeningQuestionDto) {
    await handleForeignKeyNotFound(
      async () => await this.jobProfilesService.findById(dto.jobProfileId),
      'Job profile not found',
    );

    await this.checkExisting({
      jobProfileId: dto.jobProfileId,
      screeningQuestionId: dto.screeningQuestionId,
    });

    const { deactivated, ...rest } = dto;

    return this.jobProfileScreeningQuestionsRepository.create({
      ...rest,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    jobProfileScreeningQuestionId: string,
    dto: UpdateJobProfileScreeningQuestionDto,
  ) {
    const jobProfileScreeningQuestion = await this.findOneById(
      jobProfileScreeningQuestionId,
    );

    if (dto.jobProfileId) {
      const profile = await handleForeignKeyNotFound(
        async () => await this.jobProfilesService.findById(dto.jobProfileId!),
        'Job profile not found',
      );

      // Keep the loaded relation in sync, or save() would write the old FK back.
      jobProfileScreeningQuestion.profile = profile;
    }

    await this.checkExisting({
      jobProfileId:
        dto.jobProfileId ?? jobProfileScreeningQuestion.jobProfileId,
      screeningQuestionId:
        dto.screeningQuestionId ??
        jobProfileScreeningQuestion.screeningQuestionId,
      ignoreId: jobProfileScreeningQuestionId,
    });

    const { deactivated, ...rest } = dto;

    return this.jobProfileScreeningQuestionsRepository.update(
      jobProfileScreeningQuestion,
      {
        ...rest,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated
            ? (jobProfileScreeningQuestion.deactivatedAt ?? new Date())
            : null,
        }),
      },
    );
  }

  async activate(jobProfileScreeningQuestionId: string) {
    const jobProfileScreeningQuestion = await this.findOneById(
      jobProfileScreeningQuestionId,
    );

    return this.jobProfileScreeningQuestionsRepository.activate(
      jobProfileScreeningQuestion,
    );
  }

  async deactivate(jobProfileScreeningQuestionId: string) {
    const jobProfileScreeningQuestion = await this.findOneById(
      jobProfileScreeningQuestionId,
    );

    return this.jobProfileScreeningQuestionsRepository.deactivate(
      jobProfileScreeningQuestion,
    );
  }

  async remove(jobProfileScreeningQuestionId: string) {
    await this.findOneById(jobProfileScreeningQuestionId);

    return this.jobProfileScreeningQuestionsRepository.remove(
      jobProfileScreeningQuestionId,
    );
  }

  async restore(jobProfileScreeningQuestionId: string) {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsRepository.findOneById(
        jobProfileScreeningQuestionId,
        true,
      );

    if (!jobProfileScreeningQuestion) {
      throw new NotFoundException('Job profile screening question not found');
    }

    // Restoring would break the unique (profile, question) index if an
    // active row for the same pair was created after this one was deleted.
    await this.checkExisting({
      jobProfileId: jobProfileScreeningQuestion.jobProfileId,
      screeningQuestionId: jobProfileScreeningQuestion.screeningQuestionId,
      ignoreId: jobProfileScreeningQuestionId,
    });

    return this.jobProfileScreeningQuestionsRepository.restore(
      jobProfileScreeningQuestionId,
    );
  }

  // utils
  private async checkExisting(dto: JobProfileScreeningQuestionFindOne) {
    const existing =
      await this.jobProfileScreeningQuestionsRepository.findOne(dto);

    if (existing) {
      throw new ConflictException(
        'Screening question is already added to this job profile',
      );
    }
  }
}
