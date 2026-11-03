import { StringField, UuidField } from '@/shared/decorators';

export class JobScreeningQuestionOptionItemDto {
  @UuidField({
    description:
      'Id of an existing option to update. Leave out to add a new option',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningQuestionOptionId?: string;

  @StringField({ description: 'Value of the option', example: 'yes' })
  value: string;

  @StringField({ description: 'Label of the option', example: 'Yes' })
  label: string;
}

export class JobScreeningIdealAnswerItemDto {
  @UuidField({
    description:
      'Id of an existing ideal answer to update. Leave out to add a new one',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningIdealAnswerId?: string;

  @StringField({
    description: 'Answer the employer expects from the applicant',
    example: 'yes',
  })
  idealAnswer: string;
}
