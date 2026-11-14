import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateJobScreeningQuestionTemplateGroupDto } from './create-job-screening-question-template-group.dto';

// When jobScreeningQuestionTemplateIds is sent it replaces the group's
// templates; when it is left out they stay as they are.
export class UpdateJobScreeningQuestionTemplateGroupDto extends PartialType(
  OmitType(CreateJobScreeningQuestionTemplateGroupDto, [
    'jobProfileId',
  ] as const),
) {}
