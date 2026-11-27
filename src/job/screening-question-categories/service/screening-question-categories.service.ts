import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateScreeningQuestionCategoryDto,
  FindScreeningQuestionCategoryDto,
  UpdateScreeningQuestionCategoryDto,
} from '@/job/screening-question-categories/dto';
import { ScreeningQuestionCategoryRepository } from '@/job/screening-question-categories/repository';
import { ScreeningQuestionCategoryFindOne } from '@/job/screening-question-categories/types';

@Injectable()
export class ScreeningQuestionCategoriesService {
  constructor(
    private readonly screeningQuestionCategoryRepository: ScreeningQuestionCategoryRepository,
  ) {}

  async findAll(dto: FindScreeningQuestionCategoryDto) {
    const [screeningQuestionCategories, total] =
      await this.screeningQuestionCategoryRepository.findAll(dto);

    return { data: screeningQuestionCategories, total };
  }

  async findById(screeningQuestionCategoryId: string) {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoryRepository.findById(
        screeningQuestionCategoryId,
      );

    if (!screeningQuestionCategory) {
      throw new NotFoundException('Screening question category not found');
    }

    return screeningQuestionCategory;
  }

  async create(dto: CreateScreeningQuestionCategoryDto) {
    await this.checkExistingScreeningQuestionCategory({ name: dto.name });

    const { deactivated, ...data } = dto;

    return this.screeningQuestionCategoryRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(
    screeningQuestionCategoryId: string,
    dto: UpdateScreeningQuestionCategoryDto,
  ) {
    const screeningQuestionCategory = await this.findById(
      screeningQuestionCategoryId,
    );

    if (dto.name) {
      await this.checkExistingScreeningQuestionCategory(
        { name: dto.name },
        screeningQuestionCategoryId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.screeningQuestionCategoryRepository.update(
      screeningQuestionCategory,
      {
        ...data,
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
    );
  }

  async activate(screeningQuestionCategoryId: string) {
    const screeningQuestionCategory = await this.findById(
      screeningQuestionCategoryId,
    );

    return this.screeningQuestionCategoryRepository.activate(
      screeningQuestionCategory,
    );
  }

  async deactivate(screeningQuestionCategoryId: string) {
    const screeningQuestionCategory = await this.findById(
      screeningQuestionCategoryId,
    );

    return this.screeningQuestionCategoryRepository.deactivate(
      screeningQuestionCategory,
    );
  }

  async delete(screeningQuestionCategoryId: string) {
    await this.findById(screeningQuestionCategoryId);

    return this.screeningQuestionCategoryRepository.delete(
      screeningQuestionCategoryId,
    );
  }

  async restore(screeningQuestionCategoryId: string) {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoryRepository.findById(
        screeningQuestionCategoryId,
        true,
      );

    if (!screeningQuestionCategory) {
      throw new NotFoundException('Screening question category not found');
    }

    // Names are only checked against rows that are not deleted, so the same
    // name may have been added again since this one was deleted.
    await this.checkExistingScreeningQuestionCategory(
      { name: screeningQuestionCategory.name },
      screeningQuestionCategoryId,
    );

    return this.screeningQuestionCategoryRepository.restore(
      screeningQuestionCategoryId,
    );
  }

  // ====== Helper functions ======

  async checkExistingScreeningQuestionCategory(
    dto: ScreeningQuestionCategoryFindOne,
    ignoreId?: string,
  ) {
    const existingScreeningQuestionCategory =
      await this.screeningQuestionCategoryRepository.findOne(dto, ignoreId);

    if (existingScreeningQuestionCategory) {
      throw new ConflictException(
        'A screening question category with this name already exists',
      );
    }
  }
}
