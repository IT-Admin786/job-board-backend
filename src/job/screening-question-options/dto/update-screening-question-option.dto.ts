import { PartialType } from '@nestjs/swagger';

import { CreateScreeningQuestionOptionDto } from './create-screening-question-option.dto';

export class UpdateScreeningQuestionOptionDto extends PartialType(
  CreateScreeningQuestionOptionDto,
) {}
