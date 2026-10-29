import { IntersectionType } from '@nestjs/swagger';

import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionOptionResponseDto {
  @UuidField({})
  jobScreeningQuestionOptionId: string;

  @UuidField({})
  jobScreeningQuestionId: string;

  @StringField({
    example: 'yes',
  })
  value: string;

  @StringField({
    example: 'Yes',
  })
  label: string;
}

export class JobScreeningQuestionOptionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionOptionResponseDto,
) {}
