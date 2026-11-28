import { IntersectionType } from '@nestjs/swagger';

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
