import { CreateJobScreeningQuestionDto } from '@/job/job-screening-questions/dto';

export type JobScreeningQuestionUpdate = Partial<
  Omit<CreateJobScreeningQuestionDto, 'jobId'>
>;
