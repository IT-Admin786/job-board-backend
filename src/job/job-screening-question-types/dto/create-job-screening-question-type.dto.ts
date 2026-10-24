import { NameField, StringField } from '@/shared/decorators';

export class CreateJobScreeningQuestionTypeDto {
  @NameField({
    example: 'Experience',
  })
  name: string;

  @StringField({
    example: 'How many years of {skill} experience do you have?',
  })
  questionTemplate: string;

  @StringField({
    example: 'number',
  })
  inputType: string;
}
