import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ScreeningQuestionCategoriesService } from '@/job/screening-question-categories/service';
import {
  CreateScreeningQuestionDto,
  FindScreeningQuestionDto,
  UpdateScreeningQuestionDto,
} from '@/job/screening-questions/dto';
import { ScreeningQuestionRepository } from '@/job/screening-questions/repository';
import {
  OPTION_INPUT_TYPES,
  ScreeningQuestionFindOne,
} from '@/job/screening-questions/types';
import { hashScreeningQuestion } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionsService {
  constructor(
    private readonly screeningQuestionRepository: ScreeningQuestionRepository,
    private readonly screeningQuestionCategoriesService: ScreeningQuestionCategoriesService,
  ) {}

  async findAll(dto: FindScreeningQuestionDto) {
    const [screeningQuestions, total] =
      await this.screeningQuestionRepository.findAll(dto);

    return { data: screeningQuestions, total };
  }

  async findById(screeningQuestionId: string) {
    const screeningQuestion =
      await this.screeningQuestionRepository.findById(screeningQuestionId);

    if (!screeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    return screeningQuestion;
  }

  async findByIds(screeningQuestionIds: string[]) {
    return this.screeningQuestionRepository.findByIds(screeningQuestionIds);
  }

  async create(dto: CreateScreeningQuestionDto) {
    const questionHash = hashScreeningQuestion(dto.question);
    await this.checkExistingScreeningQuestion({ questionHash });

    if (dto.screeningQuestionCategoryId) {
      await this.screeningQuestionCategoriesService.findById(
        dto.screeningQuestionCategoryId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.screeningQuestionRepository.create({
      ...data,
      questionHash,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(screeningQuestionId: string, dto: UpdateScreeningQuestionDto) {
    const screeningQuestion = await this.findById(screeningQuestionId);

    const questionHash = dto.question
      ? hashScreeningQuestion(dto.question)
      : undefined;

    if (questionHash) {
      await this.checkExistingScreeningQuestion(
        { questionHash },
        screeningQuestionId,
      );
    }

    if (dto.screeningQuestionCategoryId) {
      await this.screeningQuestionCategoriesService.findById(
        dto.screeningQuestionCategoryId,
      );
    }

    if (
      dto.inputType &&
      !OPTION_INPUT_TYPES.includes(dto.inputType) &&
      (await this.screeningQuestionRepository.hasOptions(screeningQuestionId))
    ) {
      throw new BadRequestException(
        'Remove the options of this screening question before changing it to a type without options',
      );
    }

    // Job profile ideal answers are checked against the input type they were
    // written for, so they are removed when it changes.
    const inputTypeChanged =
      dto.inputType !== undefined &&
      dto.inputType !== screeningQuestion.inputType;

    const { deactivated, ...data } = dto;

    return this.screeningQuestionRepository.update(
      screeningQuestion,
      {
        ...data,
        ...(questionHash && { questionHash }),
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
      inputTypeChanged,
    );
  }

  async activate(screeningQuestionId: string) {
    const screeningQuestion = await this.findById(screeningQuestionId);
    return this.screeningQuestionRepository.activate(screeningQuestion);
  }

  async deactivate(screeningQuestionId: string) {
    const screeningQuestion = await this.findById(screeningQuestionId);
    return this.screeningQuestionRepository.deactivate(screeningQuestion);
  }

  async delete(screeningQuestionId: string) {
    await this.findById(screeningQuestionId);

    // The soft delete doesn't trigger the foreign key's ON DELETE RESTRICT,
    // so the check is done here.
    if (
      await this.screeningQuestionRepository.isUsedByJobProfiles(
        screeningQuestionId,
      )
    ) {
      throw new BadRequestException(
        'This screening question is used by job profiles, remove it from them before deleting it',
      );
    }

    return this.screeningQuestionRepository.delete(screeningQuestionId);
  }

  async restore(screeningQuestionId: string) {
    const screeningQuestion = await this.screeningQuestionRepository.findById(
      screeningQuestionId,
      true,
    );

    if (!screeningQuestion) {
      throw new NotFoundException('Screening question not found');
    }

    // The unique index only covers rows that are not deleted, so the same
    // question may have been added again since this one was deleted.
    await this.checkExistingScreeningQuestion(
      { questionHash: screeningQuestion.questionHash },
      screeningQuestionId,
    );

    return this.screeningQuestionRepository.restore(screeningQuestionId);
  }

  // ====== Helper functions ======

  async checkExistingScreeningQuestion(
    dto: ScreeningQuestionFindOne,
    ignoreId?: string,
  ) {
    const existingScreeningQuestion =
      await this.screeningQuestionRepository.findOne(dto, ignoreId);

    if (existingScreeningQuestion !== null) {
      throw new ConflictException(
        'A screening question with this question already exists',
      );
    }
  }
}
