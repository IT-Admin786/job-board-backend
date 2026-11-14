import { CreateJobScreeningQuestionTemplateGroupDto } from '@/job/job-screening-question-template-groups/dto';

export type JobScreeningQuestionTemplateGroupCreate =
  CreateJobScreeningQuestionTemplateGroupDto;

export type JobScreeningQuestionTemplateGroupUpdate = Partial<
  Omit<JobScreeningQuestionTemplateGroupCreate, 'jobProfileId'>
>;
