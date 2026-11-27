import { PartialType } from '@nestjs/swagger';

import { CreateScreeningQuestionTypeOptionDto } from './create-screening-question-type-option.dto';

export class UpdateScreeningQuestionTypeOptionDto extends PartialType(
  CreateScreeningQuestionTypeOptionDto,
) {}
