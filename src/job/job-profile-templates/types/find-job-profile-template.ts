import { JobProfileTemplateTypeEnum } from '@/job/types';

export interface JobProfileTemplateFindOne {
  name: string;
  jobProfileId: string;
  type: JobProfileTemplateTypeEnum;
  ignoreId?: string;
}
