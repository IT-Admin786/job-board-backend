import { IsEnum } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { BooleanField, StringField, UuidField } from '@/shared/decorators';

export class CreateJobScreeningQuestionDto {
  @UuidField({
    description: 'Id of the job the question belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobId: string;

  @UuidField({
    description:
      'Id of the screening question type the question was created from. Kept for reference only',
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
}
