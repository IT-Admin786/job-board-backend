import { IntersectionType } from '@nestjs/swagger';

import { NumberField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningIdealAnswerResponseDto {
  @UuidField({})
  jobScreeningIdealAnswerId: string;

  @UuidField({})
  jobScreeningQuestionId: string;

  @StringField({ example: 'yes', nullable: true })
  idealAnswer: string | null;

  @NumberField({ example: 2, nullable: true })
  minValue: number | null;

  @NumberField({ example: 10, nullable: true })
  maxValue: number | null;
}

export class JobScreeningIdealAnswerResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningIdealAnswerResponseDto,
) {}
