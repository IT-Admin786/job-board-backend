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
  @NumberField({
    example: 80,
    nullable: true,
    description:
      'matchedQuestions / totalApplicableQuestions × 100, rounded. null when no question was evaluated',
  })
  percentage: number | null;

  @NumberField({
    example: 4,
    description:
      'Questions whose applicant answer matches the ideal answer. Placeholder estimate until applicant answers are stored',
  })
  matchedQuestions: number;

  @NumberField({
    example: 1,
    description:
      'Questions whose applicant answer does not match the ideal answer. Placeholder estimate until applicant answers are stored',
  })
  unmatchedQuestions: number;

  @NumberField({
    example: 2,
    description: 'Questions without ideal answers, which cannot be evaluated',
  })
  notEvaluatedQuestions: number;

  @NumberField({
    example: 5,
    description: 'Questions with ideal answers (matched plus unmatched)',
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
