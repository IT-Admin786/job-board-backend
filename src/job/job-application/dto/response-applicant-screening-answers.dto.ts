import { ApiProperty, OmitType } from '@nestjs/swagger';

import { JobApplicationQuestionAnswerResponseDto } from '@/job/job-application-question-answers/dto';
import { JobScreeningQuestionSingleResponseDto } from '@/job/job-screening-questions/dto';
import { NumberField, UuidField } from '@/shared/decorators';

// Screening question as loaded with its options and ideal answers, plus the
// applicant's answers. The question type relation is not loaded here.
export class ApplicantScreeningQuestionResponseDto extends OmitType(
  JobScreeningQuestionSingleResponseDto,
  ['jobScreeningQuestionType'] as const,
) {
  @ApiProperty({
    type: [JobApplicationQuestionAnswerResponseDto],
    description:
      'Answers the applicant submitted. Checkbox questions can have several',
  })
  applicationAnswers: JobApplicationQuestionAnswerResponseDto[];
}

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
      'Answered questions whose applicant answers all match the ideal answer',
  })
  matchedQuestions: number;

  @NumberField({
    example: 1,
    description:
      'Answered questions with at least one applicant answer that does not match the ideal answer',
  })
  unmatchedQuestions: number;

  @NumberField({
    example: 2,
    description:
      'Answered questions with no ideal answer or range, which cannot be evaluated',
  })
  notEvaluatedQuestions: number;

  @NumberField({
    example: 5,
    description: 'Evaluated questions (matched plus unmatched)',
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
    description:
      'Screening questions the applicant answered, in the order they were added',
  })
  questions: ApplicantScreeningQuestionResponseDto[];
}
