import { StringField, UuidField } from '@/shared/decorators';

export class CreateScreeningQuestionOptionDto {
  @UuidField({
    description: 'Id of the screening question',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  screeningQuestionId: string;

  @StringField({
    description: 'Value of job screening question option',
    example: 'yes',
  })
  value: string;

  @StringField({
    description: 'Label of job screening question option',
    example: 'Yes',
  })
  label: string;
}
