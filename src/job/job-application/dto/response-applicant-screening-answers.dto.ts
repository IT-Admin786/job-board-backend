import { ApiProperty } from '@nestjs/swagger';

import { PublicJobScreeningQuestionOptionResponseDto } from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import {
  BooleanField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class ApplicantScreeningQuestionResponseDto {
  @UuidField({})
  jobScreeningQuestionId: string;

  @StringField({ example: 'Are you authorized to work in the US?' })
  question: string;

  @StringField({
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
  })
  questionInputType: JobScreeningQuestionInputType;

  @BooleanField({ example: true })
  isRequired: boolean;

  @BooleanField({ example: false })
  dealBreaker: boolean;

  @ApiProperty({
    type: [PublicJobScreeningQuestionOptionResponseDto],
    description:
      'Options of the question. Empty unless the input is radio or checkbox',
  })
  options: PublicJobScreeningQuestionOptionResponseDto[];

  @ApiProperty({
    type: [String],
    example: ['yes'],
    description: 'Ideal answers configured by the employer',
  })
  idealAnswers: string[];

  @NumberField({ example: 2, nullable: true })
  minValue: number | null;

  @NumberField({ example: 10, nullable: true })
  maxValue: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Applicant answer. null because no applicant field is linked to screening questions',
  })
  applicantAnswer: string | null;

  @ApiProperty({
    type: Boolean,
    nullable: true,
    example: null,
    description:
      'Whether the applicant answer matches the ideal answers. null when it cannot be compared',
  })
  isMatched: boolean | null;
}

export class ApplicantScreeningMatchScoreResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 80,
    description:
      'matchedQuestions / totalApplicableQuestions × 100, rounded. null when no question was evaluated',
  })
  percentage: number | null;

  @NumberField({ example: 4 })
  matchedQuestions: number;

  @NumberField({ example: 1 })
  unmatchedQuestions: number;

  @NumberField({
    example: 2,
    description: 'Questions whose applicant answer could not be compared',
  })
  notEvaluatedQuestions: number;

  @NumberField({
    example: 5,
    description: 'Matched plus unmatched questions',
  })
  totalApplicableQuestions: number;
}

export class ApplicantScreeningAnswersResponseDto {
  @UuidField({})
  jobApplicationId: string;

  @ApiProperty({ type: ApplicantScreeningMatchScoreResponseDto })
  matchScore: ApplicantScreeningMatchScoreResponseDto;

  @ApiProperty({
    type: [ApplicantScreeningQuestionResponseDto],
    description: 'Screening questions of the job in the order they were added',
  })
  questions: ApplicantScreeningQuestionResponseDto[];
}
