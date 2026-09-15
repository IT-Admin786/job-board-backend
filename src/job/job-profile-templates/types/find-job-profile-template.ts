import { JobProfileTemplateTypeEnum } from '@/job/types';

export interface JobProfileTemplateFindOne {
  jobProfileId: string;
  type: JobProfileTemplateTypeEnum;
}
