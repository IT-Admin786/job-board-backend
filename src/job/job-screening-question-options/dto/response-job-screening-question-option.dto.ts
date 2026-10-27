import { IntersectionType } from '@nestjs/swagger';

import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionOptionResponseDto {
  @UuidField({})
  jobScreeningQuestionOptionId: string;

  @StringField({
    example: 'bachelors_degree',
  })
  value: string;

  @StringField({
    example: "Bachelor's Degree",
  })
  label: string;
}

export class JobScreeningQuestionOptionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionOptionResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
