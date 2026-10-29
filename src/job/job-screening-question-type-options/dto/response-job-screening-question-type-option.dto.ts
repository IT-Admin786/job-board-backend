import { IntersectionType } from '@nestjs/swagger';

import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTypeOptionResponseDto {
  @UuidField({})
  jobScreeningQuestionTypeOptionId: string;

  @UuidField({})
  jobScreeningQuestionTypeId: string;

  @StringField({
    example: 'yes',
  })
  value: string;

  @StringField({
    example: 'Yes',
  })
  label: string;
}

export class JobScreeningQuestionTypeOptionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionTypeOptionResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
