import { IntersectionType } from '@nestjs/swagger';

import { BooleanField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

// Returned to the applicant, so it leaves out isIdeal to keep the ideal
// answers hidden.
export class PublicJobApplicationQuestionAnswerResponseDto {
  @UuidField({})
  jobApplicationQuestionAnswerId: string;

  @UuidField({})
  jobApplicationId: string;

  @UuidField({})
  jobScreeningQuestionId: string;

  @StringField({ example: '5 years' })
  answerLabel: string;

  @StringField({ example: '5' })
  answerValue: string;
}

export class JobApplicationQuestionAnswerResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobApplicationQuestionAnswerResponseDto,
) {
  @BooleanField({
    example: true,
    description: 'Whether the answer matches the ideal answer',
  })
  isIdeal: boolean;
}
