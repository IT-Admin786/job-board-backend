import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTemplateDto } from './create-job-screening-question-template.dto';

export class UpdateJobScreeningQuestionTemplateDto extends PartialType(
  OmitType(CreateJobScreeningQuestionTemplateDto, ['jobProfileId'] as const),
) {}
