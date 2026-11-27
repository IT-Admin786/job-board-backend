import { IntersectionType } from '@nestjs/swagger';

import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicScreeningQuestionOptionResponseDto {
  @UuidField({})
  screeningQuestionOptionId: string;

  @UuidField({})
  screeningQuestionId: string;

  @StringField({
    example: 'yes',
  })
  value: string;

  @StringField({
    example: 'Yes',
  })
  label: string;
}

export class ScreeningQuestionOptionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicScreeningQuestionOptionResponseDto,
) {}
