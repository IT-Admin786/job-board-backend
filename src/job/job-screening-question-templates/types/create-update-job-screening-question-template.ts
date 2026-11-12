import { CreateJobScreeningQuestionTemplateDto } from '@/job/job-screening-question-templates/dto';

export type JobScreeningQuestionTemplateCreate =
  CreateJobScreeningQuestionTemplateDto;

export type JobScreeningQuestionTemplateUpdate = Partial<
  Omit<JobScreeningQuestionTemplateCreate, 'jobProfileId'>
>;
