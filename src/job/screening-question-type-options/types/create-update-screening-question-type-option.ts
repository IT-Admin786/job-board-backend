import { CreateScreeningQuestionTypeOptionDto } from '@/job/screening-question-type-options/dto';

export type ScreeningQuestionTypeOptionCreate = Omit<
  CreateScreeningQuestionTypeOptionDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type ScreeningQuestionTypeOptionUpdate =
  Partial<ScreeningQuestionTypeOptionCreate>;
