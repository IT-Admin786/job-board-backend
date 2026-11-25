import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { PublicJobScreeningQuestionOptionTemplateResponseDto } from '@/job/job-screening-question-option-templates/dto';
import { PublicJobScreeningQuestionTypeResponseDto } from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { PublicJobScreeningTemplateIdealAnswerResponseDto } from '@/job/job-screening-template-ideal-answers/dto';
import {
  BooleanField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionTemplateResponseDto {
  @UuidField({})
  jobScreeningQuestionTemplateId: string;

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

  @NumberField({ example: 10 })
  score: number;
}

export class JobScreeningQuestionTemplateResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionTemplateResponseDto,
) {}

export class JobScreeningQuestionTemplateListResponseDto extends JobScreeningQuestionTemplateResponseDto {
  @ApiProperty({
    type: [PublicJobScreeningQuestionOptionTemplateResponseDto],
    description:
      'Options of the template. Empty unless the input is radio or checkbox',
  })
  options: PublicJobScreeningQuestionOptionTemplateResponseDto[];

  @ApiProperty({
    type: [PublicJobScreeningTemplateIdealAnswerResponseDto],
    description: 'Ideal answers of the template',
  })
  idealAnswers: PublicJobScreeningTemplateIdealAnswerResponseDto[];
}

export class JobScreeningQuestionTemplateEmployerListResponseDto extends JobScreeningQuestionTemplateListResponseDto {
  @BooleanField({
    example: false,
    description:
      'Whether the job given as jobId already has this question. Always false without jobId',
  })
  isAdded: boolean;
}

export class JobScreeningQuestionTemplateDetailResponseDto extends JobScreeningQuestionTemplateListResponseDto {
  @ApiProperty({
    type: PublicJobScreeningQuestionTypeResponseDto,
    nullable: true,
    description: 'Question type the template was created from. null when none',
  })
  jobScreeningQuestionType: PublicJobScreeningQuestionTypeResponseDto | null;
}
