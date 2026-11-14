import { CreateJobScreeningQuestionTemplateGroupDto } from '@/job/job-screening-question-template-groups/dto';

export type JobScreeningQuestionTemplateGroupCreate = Omit<
  CreateJobScreeningQuestionTemplateGroupDto,
  'jobScreeningQuestionTemplateIds'
>;

export type JobScreeningQuestionTemplateGroupUpdate = Partial<
  Omit<JobScreeningQuestionTemplateGroupCreate, 'jobProfileId'>
>;
