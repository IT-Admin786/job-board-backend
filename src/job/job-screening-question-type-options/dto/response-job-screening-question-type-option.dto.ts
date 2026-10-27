import { IntersectionType } from '@nestjs/swagger';

import { DateField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTypeOptionResponseDto {
  @UuidField({})
  jobScreeningQuestionTypeOptionId: string;

  @UuidField({})
  jobScreeningQuestionTypeId: string;

  @UuidField({})
  jobScreeningQuestionOptionId: string;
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
