import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningTemplateIdealAnswerDto } from './create-job-screening-template-ideal-answer.dto';

export class UpdateJobScreeningTemplateIdealAnswerDto extends PartialType(
  OmitType(CreateJobScreeningTemplateIdealAnswerDto, [
    'jobScreeningQuestionTemplateId',
  ] as const),
) {}
