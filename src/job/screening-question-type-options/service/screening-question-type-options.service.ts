import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateScreeningQuestionTypeOptionDto,
  FindScreeningQuestionTypeOptionDto,
  UpdateScreeningQuestionTypeOptionDto,
} from '@/job/screening-question-type-options/dto';
import { ScreeningQuestionTypeOptionRepository } from '@/job/screening-question-type-options/repository';
import { ScreeningQuestionTypeOptionFindOne } from '@/job/screening-question-type-options/types';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import { OPTION_INPUT_TYPES } from '@/job/screening-questions/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionTypeOptionsService {
  constructor(
    private readonly screeningQuestionTypeOptionRepository: ScreeningQuestionTypeOptionRepository,
    private readonly screeningQuestionsService: ScreeningQuestionsService,
  ) {}

  async findAll(dto: FindScreeningQuestionTypeOptionDto) {
    const [screeningQuestionTypeOptions, total] =
      await this.screeningQuestionTypeOptionRepository.findAll(dto);

    return { data: screeningQuestionTypeOptions, total };
  }

  async findById(screeningQuestionTypeOptionId: string) {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionRepository.findById(
        screeningQuestionTypeOptionId,
      );

    if (!screeningQuestionTypeOption) {
      throw new NotFoundException('Screening question type option not found');
    }

    return screeningQuestionTypeOption;
  }

  async create(dto: CreateScreeningQuestionTypeOptionDto) {
    await this.checkReferences(dto);
    await this.checkExistingScreeningQuestionTypeOption({
      screeningQuestionId: dto.screeningQuestionId,
      value: dto.value,
    });

    const { deactivated, ...data } = dto;

    return this.screeningQuestionTypeOptionRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    screeningQuestionTypeOptionId: string,
    dto: UpdateScreeningQuestionTypeOptionDto,
  ) {
    const screeningQuestionTypeOption = await this.findById(
      screeningQuestionTypeOptionId,
    );

    await this.checkReferences(dto);

    if (dto.screeningQuestionId || dto.value) {
      await this.checkExistingScreeningQuestionTypeOption(
        {
          screeningQuestionId:
            dto.screeningQuestionId ??
            screeningQuestionTypeOption.screeningQuestionId,
          value: dto.value ?? screeningQuestionTypeOption.value,
        },
        screeningQuestionTypeOptionId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.screeningQuestionTypeOptionRepository.update(
      screeningQuestionTypeOption,
      {
        ...data,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
    );
  }

  async activate(screeningQuestionTypeOptionId: string) {
    const screeningQuestionTypeOption = await this.findById(
      screeningQuestionTypeOptionId,
    );
    return this.screeningQuestionTypeOptionRepository.activate(
      screeningQuestionTypeOption,
    );
  }

  async deactivate(screeningQuestionTypeOptionId: string) {
    const screeningQuestionTypeOption = await this.findById(
      screeningQuestionTypeOptionId,
    );
    return this.screeningQuestionTypeOptionRepository.deactivate(
      screeningQuestionTypeOption,
    );
  }

  async delete(screeningQuestionTypeOptionId: string) {
    await this.findById(screeningQuestionTypeOptionId);
    return this.screeningQuestionTypeOptionRepository.delete(
      screeningQuestionTypeOptionId,
    );
  }

  async restore(screeningQuestionTypeOptionId: string) {
    const screeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionRepository.findById(
        screeningQuestionTypeOptionId,
        true,
      );

    if (!screeningQuestionTypeOption) {
      throw new NotFoundException('Screening question type option not found');
    }

    // The unique index only covers rows that are not deleted, so the same value
    // may have been added again since this one was deleted.
    await this.checkExistingScreeningQuestionTypeOption(
      {
        screeningQuestionId: screeningQuestionTypeOption.screeningQuestionId,
        value: screeningQuestionTypeOption.value,
      },
      screeningQuestionTypeOptionId,
    );

    return this.screeningQuestionTypeOptionRepository.restore(
      screeningQuestionTypeOptionId,
    );
  }

  // ====== Helper functions ======

  async checkReferences(dto: UpdateScreeningQuestionTypeOptionDto) {
    const { screeningQuestionId } = dto;

    if (screeningQuestionId) {
      let screeningQuestion: ScreeningQuestionsEntity | undefined;

      await handleForeignKeyNotFound(async () => {
        screeningQuestion =
          await this.screeningQuestionsService.findById(screeningQuestionId);
      }, 'Screening question not found');

      if (
        screeningQuestion &&
        !OPTION_INPUT_TYPES.includes(screeningQuestion.inputType)
      ) {
        throw new BadRequestException(
          'Options can only be added to radio or checkbox question types',
        );
      }
    }
  }

  async checkExistingScreeningQuestionTypeOption(
    dto: ScreeningQuestionTypeOptionFindOne,
    ignoreId?: string,
  ) {
    const existingScreeningQuestionTypeOption =
      await this.screeningQuestionTypeOptionRepository.findOne(dto, ignoreId);

    if (existingScreeningQuestionTypeOption !== null) {
      throw new ConflictException(
        'An option with this value is already added to the screening question',
      );
    }
  }
}
