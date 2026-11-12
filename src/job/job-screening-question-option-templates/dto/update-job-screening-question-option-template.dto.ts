import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionOptionTemplateDto } from './create-job-screening-question-option-template.dto';

export class UpdateJobScreeningQuestionOptionTemplateDto extends PartialType(
  OmitType(CreateJobScreeningQuestionOptionTemplateDto, [
    'jobScreeningQuestionTemplateId',
  ] as const),
) {}
