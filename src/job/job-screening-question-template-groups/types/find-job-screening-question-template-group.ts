import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';

export interface JobScreeningQuestionTemplateGroupExistsOptions {
  withDeleted?: boolean;
}

export interface JobScreeningQuestionTemplateGroupFindOne {
  jobProfileId: string;
  name: string;
}

// A group as the API returns it: its templates instead of the join rows.
export type JobScreeningQuestionTemplateGroupWithTemplates = Omit<
  JobScreeningQuestionTemplateGroupEntity,
  'items'
> & {
  templates: JobScreeningQuestionTemplateEntity[];
};
