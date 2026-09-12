import { CreateJobProfileTemplateDto } from '@/job/job-profile-templates/dto';

export type JobProfileTemplateCreate = Omit<
  CreateJobProfileTemplateDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobProfileTemplateUpdate = Partial<JobProfileTemplateCreate>;
