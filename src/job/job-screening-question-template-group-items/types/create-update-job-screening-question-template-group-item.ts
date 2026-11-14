import { CreateJobScreeningQuestionTemplateGroupItemDto } from '@/job/job-screening-question-template-group-items/dto';

export type JobScreeningQuestionTemplateGroupItemCreate =
  CreateJobScreeningQuestionTemplateGroupItemDto;

export type JobScreeningQuestionTemplateGroupItemUpdate = Partial<
  Omit<
    JobScreeningQuestionTemplateGroupItemCreate,
    'jobScreeningQuestionTemplateGroupId'
  >
>;
