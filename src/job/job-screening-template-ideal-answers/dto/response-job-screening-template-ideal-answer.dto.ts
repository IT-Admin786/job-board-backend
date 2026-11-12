import { IntersectionType } from '@nestjs/swagger';

import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningTemplateIdealAnswerResponseDto {
  @UuidField({})
  jobScreeningTemplateIdealAnswerId: string;

  @UuidField({})
  jobScreeningQuestionTemplateId: string;

  @StringField({
    example: '5',
  })
  idealAnswer: string;
}

export class JobScreeningTemplateIdealAnswerResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningTemplateIdealAnswerResponseDto,
) {}
