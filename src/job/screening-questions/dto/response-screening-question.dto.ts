import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';

import { PublicScreeningQuestionOptionResponseDto } from '@/job/screening-question-options/dto';
import {
  DateField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicScreeningQuestionResponseDto {
  @UuidField({})
  screeningQuestionId: string;

  @UuidField({ nullable: true })
  screeningQuestionCategoryId: string | null;

  @NameField({
    example: 'Experience',
  })
  label: string;

  @StringField({
    example: 'How many years of {skill} experience do you have?',
  })
  question: string;

  @StringField({
    example: 'number',
  })
  inputType: string;

  @ApiPropertyOptional({
    type: [PublicScreeningQuestionOptionResponseDto],
    description: 'Options of a radio or checkbox question. Returned by lists',
  })
  options?: PublicScreeningQuestionOptionResponseDto[];
}

export class ScreeningQuestionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicScreeningQuestionResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
