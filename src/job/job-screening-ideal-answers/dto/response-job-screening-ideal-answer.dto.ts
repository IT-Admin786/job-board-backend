import { IntersectionType } from '@nestjs/swagger';

import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningIdealAnswerResponseDto {
  @UuidField({})
  jobScreeningIdealAnswerId: string;

  @UuidField({})
  jobScreeningQuestionId: string;

  @StringField({
    example: '5',
  })
  idealAnswer: string;
}

export class JobScreeningIdealAnswerResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningIdealAnswerResponseDto,
) {}
