import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { PublicJobScreeningQuestionTypeResponseDto } from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { BooleanField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTemplateResponseDto {
  @UuidField({})
  jobScreeningQuestionTemplateId: string;

  @UuidField({})
  jobProfileId: string;

  @UuidField({ nullable: true })
  jobScreeningQuestionTypeId: string | null;

  @StringField({ example: 'Are you comfortable working weekends?' })
  question: string;

  @StringField({
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
  })
  questionInputType: string;

  @BooleanField({ example: false })
  dealBreaker: boolean;

  @BooleanField({ example: true })
  isRequired: boolean;
}

export class JobScreeningQuestionTemplateResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionTemplateResponseDto,
) {}

export class JobScreeningQuestionTemplateDetailResponseDto extends JobScreeningQuestionTemplateResponseDto {
  @ApiProperty({
    type: PublicJobScreeningQuestionTypeResponseDto,
    nullable: true,
    description: 'Question type the template was created from. null when none',
  })
  jobScreeningQuestionType: PublicJobScreeningQuestionTypeResponseDto | null;
}
