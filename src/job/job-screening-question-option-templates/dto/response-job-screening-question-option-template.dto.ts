import { IntersectionType } from '@nestjs/swagger';

import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionOptionTemplateResponseDto {
  @UuidField({})
  jobScreeningQuestionOptionTemplateId: string;

  @UuidField({})
  jobScreeningQuestionTemplateId: string;

  @StringField({
    example: 'yes',
  })
  value: string;

  @StringField({
    example: 'Yes',
  })
  label: string;
}

export class JobScreeningQuestionOptionTemplateResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionOptionTemplateResponseDto,
) {}
