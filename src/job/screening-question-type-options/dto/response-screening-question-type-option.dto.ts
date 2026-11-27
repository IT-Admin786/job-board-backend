import { IntersectionType } from '@nestjs/swagger';

import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicScreeningQuestionTypeOptionResponseDto {
  @UuidField({})
  screeningQuestionTypeOptionId: string;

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

export class ScreeningQuestionTypeOptionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicScreeningQuestionTypeOptionResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
