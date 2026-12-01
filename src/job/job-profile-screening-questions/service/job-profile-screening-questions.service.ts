import {
  BadRequestException,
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
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
import { handleForeignKeyNotFound, validateIdealAnswer } from '@/shared/utils';

@Injectable()
export class JobProfileScreeningQuestionsService {
  constructor(
    private readonly jobProfileScreeningQuestionsRepository: JobProfileScreeningQuestionsRepository,
    private readonly jobProfilesService: JobProfilesService,
    private readonly screeningQuestionsService: ScreeningQuestionsService,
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

  async findActiveByJobProfileId(jobProfileId: string) {
    await this.jobProfilesService.findById(jobProfileId);

    return this.jobProfileScreeningQuestionsRepository.findActiveByJobProfileId(
      jobProfileId,
    );
  }

  async create(dto: CreateJobProfileScreeningQuestionDto) {
    await handleForeignKeyNotFound(
      async () => await this.jobProfilesService.findById(dto.jobProfileId),
      'Job profile not found',
    );

    const screeningQuestion = await this.checkScreeningQuestion(
      dto.screeningQuestionId,
    );

    this.checkRange(screeningQuestion.inputType, dto.minValue, dto.maxValue);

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
        async () => await this.jobProfilesService.findById(dto.jobProfileId),
        'Job profile not found',
      );

      // Keep the loaded relation in sync, or save() would write the old FK back.
      jobProfileScreeningQuestion.profile = profile;
    }

    const screeningQuestionChanged =
      dto.screeningQuestionId !== undefined &&
      dto.screeningQuestionId !==
        jobProfileScreeningQuestion.screeningQuestionId;

    if (screeningQuestionChanged) {
      // Same as the profile: keep the loaded relation in sync with the new FK.
      jobProfileScreeningQuestion.screeningQuestion =
        await this.checkScreeningQuestion(dto.screeningQuestionId);
    }

    await this.checkExisting({
      jobProfileId:
        dto.jobProfileId ?? jobProfileScreeningQuestion.jobProfileId,
      screeningQuestionId:
        dto.screeningQuestionId ??
        jobProfileScreeningQuestion.screeningQuestionId,
      ignoreId: jobProfileScreeningQuestionId,
    });

    const { deactivated, idealAnswers, ...rest } = dto;

    // The old answers and range were written for the old question, so a new
    // question replaces them: with the ones sent, or with none.
    const newIdealAnswers =
      idealAnswers ?? (screeningQuestionChanged ? [] : undefined);
    const minValue =
      dto.minValue !== undefined
        ? dto.minValue
        : screeningQuestionChanged
          ? null
          : jobProfileScreeningQuestion.minValue;
    const maxValue =
      dto.maxValue !== undefined
        ? dto.maxValue
        : screeningQuestionChanged
          ? null
          : jobProfileScreeningQuestion.maxValue;

    this.checkRange(
      jobProfileScreeningQuestion.screeningQuestion.inputType,
      minValue,
      maxValue,
    );

    for (const idealAnswer of newIdealAnswers ?? []) {
      validateIdealAnswer(
        jobProfileScreeningQuestion.screeningQuestion.inputType,
        idealAnswer,
      );
    }

    return this.jobProfileScreeningQuestionsRepository.update(
      jobProfileScreeningQuestion,
      {
        ...rest,
        minValue,
        maxValue,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated
            ? (jobProfileScreeningQuestion.deactivatedAt ?? new Date())
            : null,
        }),
      },
      newIdealAnswers,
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

    // Its screening question may have been deleted since.
    await handleForeignKeyNotFound(
      async () =>
        await this.screeningQuestionsService.findById(
          jobProfileScreeningQuestion.screeningQuestionId,
        ),
      'Screening question not found',
    );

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

  // New links can't point at an inactive screening question.
  private async checkScreeningQuestion(screeningQuestionId: string) {
    const screeningQuestion = await handleForeignKeyNotFound(
      async () =>
        await this.screeningQuestionsService.findById(screeningQuestionId),
      'Screening question not found',
    );

    if (screeningQuestion.deactivatedAt) {
      throw new BadRequestException('Screening question is inactive');
    }

    return screeningQuestion;
  }

  // Min/max are only for numeric questions.
  private checkRange(
    inputType: JobScreeningQuestionInputType,
    minValue?: number | null,
    maxValue?: number | null,
  ) {
    const hasMin = minValue !== undefined && minValue !== null;
    const hasMax = maxValue !== undefined && maxValue !== null;

    if (
      (hasMin || hasMax) &&
      inputType !== JobScreeningQuestionInputType.NUMERIC
    ) {
      throw new BadRequestException(
        'Min and max values are only allowed for numeric questions',
      );
    }

    if (hasMin && hasMax && minValue > maxValue) {
      throw new BadRequestException(
        'Min value cannot be greater than max value',
      );
    }
  }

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
