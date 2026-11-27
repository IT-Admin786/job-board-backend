import { IntersectionType } from '@nestjs/swagger';

import { DateField, NameField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicScreeningQuestionCategoryResponseDto {
  @UuidField({})
  screeningQuestionCategoryId: string;

  @NameField({
    example: 'Experience',
  })
  name: string;
}

export class ScreeningQuestionCategoryResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicScreeningQuestionCategoryResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
