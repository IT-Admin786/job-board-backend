import { IntersectionType } from '@nestjs/swagger';

import { DateField, NameField, StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTypeResponseDto {
  @StringField({})
  screeningQuestionId: string;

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

export class JobScreeningQuestionTypeResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionTypeResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
