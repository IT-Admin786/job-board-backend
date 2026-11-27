import { IsEnum } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
import { BooleanField, NameField, StringField } from '@/shared/decorators';

export class CreateScreeningQuestionDto {
  @NameField({
    description: 'Label of the screening question',
    example: 'Experience',
  })
  label: string;

  @StringField({
    description: 'Question text of the screening question',
    example: 'How many years of experience do you have?',
  })
  question: string;

  @StringField({
    description: 'Input type of the answer',
    example: JobScreeningQuestionInputType.NUMERIC,
    enum: JobScreeningQuestionInputType,
  })
  @IsEnum(JobScreeningQuestionInputType)
  inputType: JobScreeningQuestionInputType;

  @BooleanField({
    description: 'Deactivated status of the screening question',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
