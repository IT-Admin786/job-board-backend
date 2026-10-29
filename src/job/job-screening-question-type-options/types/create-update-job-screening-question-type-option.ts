export interface JobScreeningQuestionTypeOptionCreate {
  jobScreeningQuestionTypeId: string;
  jobScreeningQuestionOptionId: string;
  deactivatedAt: Date | null;
}

export type JobScreeningQuestionTypeOptionUpdate =
  Partial<JobScreeningQuestionTypeOptionCreate>;
