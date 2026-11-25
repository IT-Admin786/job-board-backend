import { IsEnum, IsInt } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import {
  BooleanField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';

// Options, ideal answers and min/max come later.
export class CreateJobScreeningQuestionTemplateDto {
  @UuidField({
    description:
      'Id of the screening question type the template was created from. Kept for reference only',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;

  @StringField({
    description: 'Question to ask the applicant',
    example: 'Are you comfortable working weekends?',
  })
  question: string;

  @StringField({
    description: 'Input type of the answer',
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
  })
  @IsEnum(JobScreeningQuestionInputType)
  questionInputType: JobScreeningQuestionInputType;

  @BooleanField({
    description: 'Reject the applicant if the answer does not match',
    example: false,
    optional: true,
  })
  dealBreaker?: boolean;

  @BooleanField({
    description: 'Whether the applicant must answer the question',
    example: true,
    optional: true,
  })
  isRequired?: boolean;

  @NumberField({
    description:
      'Score used to rank the template. Higher scores are listed first',
    example: 10,
    maximum: 2147483647,
    minimum: 0,
    optional: true,
  })
  @IsInt()
  score?: number;
}
