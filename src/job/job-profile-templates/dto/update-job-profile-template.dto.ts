import { PartialType } from '@nestjs/swagger';

import { CreateJobProfileTemplateDto } from './create-job-profile-template.dto';

export class UpdateJobProfileTemplateDto extends PartialType(
  CreateJobProfileTemplateDto,
  {
    skipNullProperties: false,
  },
) {}
