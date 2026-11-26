import { PartialType } from '@nestjs/swagger';

import { CreateScreeningQuestionCategoryDto } from './create-screening-question-category.dto';

export class UpdateScreeningQuestionCategoryDto extends PartialType(
  CreateScreeningQuestionCategoryDto,
) {}
