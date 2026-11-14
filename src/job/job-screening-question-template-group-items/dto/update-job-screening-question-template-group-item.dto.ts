import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTemplateGroupItemDto } from './create-job-screening-question-template-group-item.dto';

export class UpdateJobScreeningQuestionTemplateGroupItemDto extends PartialType(
  OmitType(CreateJobScreeningQuestionTemplateGroupItemDto, [
    'jobScreeningQuestionTemplateGroupId',
  ] as const),
) {}
