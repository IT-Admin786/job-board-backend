import { CreateJobScreeningTemplateIdealAnswerDto } from '@/job/job-screening-template-ideal-answers/dto';

export type JobScreeningTemplateIdealAnswerCreate =
  CreateJobScreeningTemplateIdealAnswerDto;

export type JobScreeningTemplateIdealAnswerUpdate = Partial<
  Omit<JobScreeningTemplateIdealAnswerCreate, 'jobScreeningQuestionTemplateId'>
>;
