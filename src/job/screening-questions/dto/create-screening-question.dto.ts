import { IsEnum } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
import {
  BooleanField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateScreeningQuestionDto {
  @UuidField({
    description: 'Id of the screening question category',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
    nullable: true,
  })
  screeningQuestionCategoryId?: string | null;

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
