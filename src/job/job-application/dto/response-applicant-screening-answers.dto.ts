import { ApiProperty, OmitType } from '@nestjs/swagger';

import { JobScreeningQuestionSingleResponseDto } from '@/job/job-screening-questions/dto';
import { NumberField, UuidField } from '@/shared/decorators';

// Screening question as loaded with its options and ideal answers. The
// question type relation is not loaded here.
export class ApplicantScreeningQuestionResponseDto extends OmitType(
  JobScreeningQuestionSingleResponseDto,
  ['jobScreeningQuestionType'] as const,
) {}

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
