import { ApiProperty, IntersectionType, OmitType } from '@nestjs/swagger';

import { JobScreeningIdealAnswerResponseDto } from '@/job/job-screening-ideal-answers/dto';
import {
  JobScreeningQuestionOptionResponseDto,
  PublicJobScreeningQuestionOptionResponseDto,
} from '@/job/job-screening-question-options/dto';
import {
  JobScreeningQuestionTypeResponseDto,
  PublicJobScreeningQuestionTypeResponseDto,
} from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import {
  BooleanField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionResponseDto {
  @UuidField({})
  jobScreeningQuestionId: string;

  @UuidField({})
  jobId: string;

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

  @NumberField({ example: 2, nullable: true })
  minValue: number | null;

  @NumberField({ example: 10, nullable: true })
  maxValue: number | null;
}

export class JobScreeningQuestionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionResponseDto,
) {}

export class JobScreeningQuestionDetailResponseDto extends JobScreeningQuestionResponseDto {
  @ApiProperty({
    type: PublicJobScreeningQuestionTypeResponseDto,
    nullable: true,
    description: 'Question type the question was created from. null when none',
  })
  jobScreeningQuestionType: PublicJobScreeningQuestionTypeResponseDto | null;

  @ApiProperty({
    type: [PublicJobScreeningQuestionOptionResponseDto],
    description:
      'Options of the question. Empty unless the input is radio or checkbox',
  })
  options: PublicJobScreeningQuestionOptionResponseDto[];
}

export class JobScreeningQuestionSingleResponseDto extends JobScreeningQuestionResponseDto {
  @ApiProperty({
    type: JobScreeningQuestionTypeResponseDto,
    nullable: true,
    description: 'Question type the question was created from. null when none',
  })
  jobScreeningQuestionType: JobScreeningQuestionTypeResponseDto | null;

  @ApiProperty({
    type: [JobScreeningQuestionOptionResponseDto],
    description:
      'Options of the question. Empty unless the input is radio or checkbox',
  })
  options: JobScreeningQuestionOptionResponseDto[];

  @ApiProperty({
    type: [JobScreeningIdealAnswerResponseDto],
    description: 'Ideal answers used to screen the applicant',
  })
  idealAnswers: JobScreeningIdealAnswerResponseDto[];
}

// Returned to applicants. minValue, maxValue and idealAnswers are left out so
// the applicant can't work out the ideal answers.
export class ApplicantJobScreeningQuestionResponseDto extends OmitType(
  PublicJobScreeningQuestionResponseDto,
  ['minValue', 'maxValue'],
) {
  @ApiProperty({
    type: [PublicJobScreeningQuestionOptionResponseDto],
    description:
      'Options of the question. Empty unless the input is radio or checkbox',
  })
  options: PublicJobScreeningQuestionOptionResponseDto[];
}
