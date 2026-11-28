import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateScreeningQuestionOptionDto,
  FindScreeningQuestionOptionDto,
  UpdateScreeningQuestionOptionDto,
} from '@/job/screening-question-options/dto';
import { ScreeningQuestionOptionRepository } from '@/job/screening-question-options/repository';
import { ScreeningQuestionOptionFindOne } from '@/job/screening-question-options/types';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { ScreeningQuestionsService } from '@/job/screening-questions/service';
import { OPTION_INPUT_TYPES } from '@/job/screening-questions/types';
import { handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class ScreeningQuestionOptionsService {
  constructor(
    private readonly screeningQuestionOptionRepository: ScreeningQuestionOptionRepository,
    private readonly screeningQuestionsService: ScreeningQuestionsService,
  ) {}

  async findAll(dto: FindScreeningQuestionOptionDto) {
    const [screeningQuestionOptions, total] =
      await this.screeningQuestionOptionRepository.findAll(dto);

    return { data: screeningQuestionOptions, total };
  }

  async findById(screeningQuestionOptionId: string) {
    const screeningQuestionOption =
      await this.screeningQuestionOptionRepository.findById(
        screeningQuestionOptionId,
      );

    if (!screeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    return screeningQuestionOption;
  }

  async create(dto: CreateScreeningQuestionOptionDto) {
    await this.checkReferences(dto);
    await this.checkExistingScreeningQuestionOption({
      screeningQuestionId: dto.screeningQuestionId,
      value: dto.value,
    });

    return this.screeningQuestionOptionRepository.create(dto);
  }

  async update(
    screeningQuestionOptionId: string,
    dto: UpdateScreeningQuestionOptionDto,
  ) {
    const screeningQuestionOption = await this.findById(
      screeningQuestionOptionId,
    );

    await this.checkReferences(dto);

    if (dto.screeningQuestionId || dto.value) {
      await this.checkExistingScreeningQuestionOption(
        {
          screeningQuestionId:
            dto.screeningQuestionId ??
            screeningQuestionOption.screeningQuestionId,
          value: dto.value ?? screeningQuestionOption.value,
        },
        screeningQuestionOptionId,
      );
    }

    return this.screeningQuestionOptionRepository.update(
      screeningQuestionOption,
      dto,
    );
  }

  async delete(screeningQuestionOptionId: string) {
    await this.findById(screeningQuestionOptionId);
    return this.screeningQuestionOptionRepository.delete(
      screeningQuestionOptionId,
    );
  }

  async restore(screeningQuestionOptionId: string) {
    const screeningQuestionOption =
      await this.screeningQuestionOptionRepository.findById(
        screeningQuestionOptionId,
        true,
      );

    if (!screeningQuestionOption) {
      throw new NotFoundException('Screening question option not found');
    }

    // The question may have been deleted or changed to a type without options
    // since this option was deleted.
    await this.checkReferences({
      screeningQuestionId: screeningQuestionOption.screeningQuestionId,
    });

    // The unique index only covers rows that are not deleted, so the same value
    // may have been added again since this one was deleted.
    await this.checkExistingScreeningQuestionOption(
      {
        screeningQuestionId: screeningQuestionOption.screeningQuestionId,
        value: screeningQuestionOption.value,
      },
      screeningQuestionOptionId,
    );

    return this.screeningQuestionOptionRepository.restore(
      screeningQuestionOptionId,
    );
  }

  // ====== Helper functions ======

  async checkReferences(dto: UpdateScreeningQuestionOptionDto) {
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

  async checkExistingScreeningQuestionOption(
    dto: ScreeningQuestionOptionFindOne,
    ignoreId?: string,
  ) {
    const existingScreeningQuestionOption =
      await this.screeningQuestionOptionRepository.findOne(dto, ignoreId);

    if (existingScreeningQuestionOption !== null) {
      throw new ConflictException(
        'An option with this value is already added to the screening question',
      );
    }
  }
}
