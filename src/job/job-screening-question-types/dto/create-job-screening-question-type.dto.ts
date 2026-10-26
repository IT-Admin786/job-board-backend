import { BooleanField, NameField, StringField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTypeDto {
  @NameField({
    description: 'Name of job screening question type',
    example: 'Experience',
  })
  name: string;

  @StringField({
    description: 'Question template of job screening question type',
    example: 'How many years of {skill} experience do you have?',
  })
  questionTemplate: string;

  @StringField({
    description: 'Input type of the answer',
    example: 'number',
  })
  inputType: string;

  @BooleanField({
    description: 'Deactivated status of the job screening question type',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
