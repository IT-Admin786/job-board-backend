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
      'Id of a predefined screening question type. Send either this or customQuestion with customQuestionInputType',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;

  @StringField({
    description: 'Question written by the employer',
    example: 'Are you comfortable working weekends?',
    optional: true,
  })
  customQuestion?: string;

  @StringField({
    description: 'Input type of the answer to the custom question',
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
    optional: true,
  })
  @IsEnum(JobScreeningQuestionInputType)
  customQuestionInputType?: JobScreeningQuestionInputType;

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
