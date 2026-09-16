import { CreateJobBenefitTemplateDto } from '@/job/job-benefit-templates/dto';

export type JobBenefitTemplateCreate = Omit<
  CreateJobBenefitTemplateDto,
  'deactivated'
> & {
  deactivatedAt: Date | null;
};

export type JobBenefitTemplateUpdate = Partial<JobBenefitTemplateCreate>;
