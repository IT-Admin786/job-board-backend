import { CreateScreeningQuestionCategoryDto } from '@/job/screening-question-categories/dto';

export type ScreeningQuestionCategoryCreate = Omit<
  CreateScreeningQuestionCategoryDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type ScreeningQuestionCategoryUpdate =
  Partial<ScreeningQuestionCategoryCreate>;
