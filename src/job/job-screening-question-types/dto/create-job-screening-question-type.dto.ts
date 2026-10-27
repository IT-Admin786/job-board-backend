import { IsEnum } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { BooleanField, NameField, StringField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTypeDto {
  @NameField({
    description: 'Name of job screening question type',
    example: 'Experience',
  })
  name: string;

  @StringField({
    description: 'Question template of job screening question type',
    example: 'How many years of experience do you have?',
  })
  questionTemplate: string;

  @StringField({
    description: 'Input type of the answer',
    example: JobScreeningQuestionInputType.NUMERIC,
    enum: JobScreeningQuestionInputType,
  })
  @IsEnum(JobScreeningQuestionInputType)
  inputType: JobScreeningQuestionInputType;

  @BooleanField({
    description: 'Deactivated status of the job screening question type',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
