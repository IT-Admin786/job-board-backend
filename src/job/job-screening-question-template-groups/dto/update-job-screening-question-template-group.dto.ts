import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTemplateGroupDto } from './create-job-screening-question-template-group.dto';

export class UpdateJobScreeningQuestionTemplateGroupDto extends PartialType(
  OmitType(CreateJobScreeningQuestionTemplateGroupDto, [
    'jobProfileId',
  ] as const),
) {}
