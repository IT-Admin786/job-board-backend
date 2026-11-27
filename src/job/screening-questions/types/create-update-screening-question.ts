import { CreateScreeningQuestionDto } from '@/job/screening-questions/dto';

export type ScreeningQuestionCreate = Omit<
  CreateScreeningQuestionDto,
  'deactivated'
> & {
  questionHash: string;
  deactivatedAt: Date | null;
};

export type ScreeningQuestionUpdate = Partial<ScreeningQuestionCreate>;
