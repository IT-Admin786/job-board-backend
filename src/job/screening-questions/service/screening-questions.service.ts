import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateScreeningQuestionDto,
  FindScreeningQuestionDto,
  UpdateScreeningQuestionDto,
} from '@/job/screening-questions/dto';
import { ScreeningQuestionRepository } from '@/job/screening-questions/repository';
import { ScreeningQuestionFindOne } from '@/job/screening-questions/types';

@Injectable()
export class ScreeningQuestionsService {
  constructor(
    private readonly screeningQuestionRepository: ScreeningQuestionRepository,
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
    await this.checkExistingScreeningQuestion({ label: dto.label });

    const { deactivated, ...data } = dto;

    return this.screeningQuestionRepository.create({
      ...data,
      deactivatedAt: deactivated ? new Date() : null,
    });
  }

  async update(screeningQuestionId: string, dto: UpdateScreeningQuestionDto) {
    const screeningQuestion = await this.findById(screeningQuestionId);

    if (dto.label) {
      await this.checkExistingScreeningQuestion(
        { label: dto.label },
        screeningQuestionId,
      );
    }

    const { deactivated, ...data } = dto;

    return this.screeningQuestionRepository.update(screeningQuestion, {
      ...data,
      ...(deactivated !== undefined && {
        deactivatedAt: deactivated ? new Date() : null,
      }),
    });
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
        'A screening question with this label already exists',
      );
    }
  }
}
