import { CreateJobScreeningQuestionOptionTemplateDto } from '@/job/job-screening-question-option-templates/dto';

export type JobScreeningQuestionOptionTemplateCreate =
  CreateJobScreeningQuestionOptionTemplateDto;

export type JobScreeningQuestionOptionTemplateUpdate = Partial<
  Omit<
    JobScreeningQuestionOptionTemplateCreate,
    'jobScreeningQuestionTemplateId'
  >
>;
