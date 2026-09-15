import { PartialType } from '@nestjs/swagger';

import { CreateJobBenefitTemplateDto } from './create-job-benefit-template.dto';

export class UpdateJobBenefitTemplateDto extends PartialType(
  CreateJobBenefitTemplateDto,
) {}
